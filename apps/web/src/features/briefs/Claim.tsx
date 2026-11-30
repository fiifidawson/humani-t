/**
 * How a brief's statements are shown (UI_UX_SPEC §8.1, §8.2, §8.4): the
 * strength meter with its word, a claim with its citation chips, or marked as
 * reasoning with none. These are the pieces every brief view shares.
 */

import { Box, chakra, Text } from "@chakra-ui/react";
import { FileText, Folder, Sparkle, TriangleAlert } from "lucide-react";
import type { components } from "../../api/schema.gen";
import { MaskedText } from "../reviews/MaskedText";
import { STRENGTHS, type Strength } from "./words";

type Schemas = components["schemas"];
export type Claim = Schemas["ClaimOut"];
export type BriefSource = Schemas["SourceOut"];
/** What a chip needs of a source: a brief's sources and an answer's both give it. */
export type ChipSource = Pick<
	BriefSource,
	"tag" | "has_passage" | "source_kind" | "title" | "year"
>;
/** Open the source panel for `tag`; `chip` is the chip pressed, which takes focus back on close. */
export type OnOpenSource = (tag: string, chip: HTMLElement) => void;

/** The word is the label; the meter repeats it and is hidden from screen readers (§10.2). */
export function EvidenceBadge({ strength }: { strength: Strength }) {
	const { word, dots, tone, meaning } = STRENGTHS[strength];
	return (
		<Box
			as="span"
			display="inline-flex"
			alignItems="center"
			gap="2"
			title={meaning}
		>
			<ScoreBar value={dots} max={3} tone={tone} width="12" />
			<Text as="span" fontWeight="medium" fontSize="sm">
				{word}
			</Text>
		</Box>
	);
}

/**
 * A short bar in `max` steps, the first `value` filled in `tone`. It repeats a word
 * shown beside it, so screen readers skip it (UI_UX_SPEC §10.2).
 */
export function ScoreBar({
	value,
	max,
	tone,
	width,
}: {
	value: number;
	max: number;
	tone: string;
	width: string;
}) {
	return (
		<Box
			as="span"
			aria-hidden="true"
			data-meter=""
			data-value={value}
			data-max={max}
			display="inline-flex"
			gap="0.5"
			w={width}
			flex="none"
		>
			{Array.from({ length: max }, (_, step) => (
				<Box
					as="span"
					// biome-ignore lint/suspicious/noArrayIndexKey: a step has no identity but its place
					key={step}
					flex="1"
					h="1.5"
					rounded="full"
					bg={step < value ? tone : "bg.muted"}
					// The empty steps still show the scale when the colour is unclear.
					borderWidth={step < value ? "0" : "1px"}
					borderColor="border"
				/>
			))}
		</Box>
	);
}

const Chip = chakra("button", {
	base: {
		display: "inline-flex",
		alignItems: "center",
		gap: "1",
		// Shorter than the line of text it sits in, so it never reaches the line above.
		// A target inside a sentence is exempt from the 24 px minimum (WCAG 2.5.8).
		px: "1.5",
		py: "0",
		mx: "0.5",
		lineHeight: "1.5",
		rounded: "card",
		borderWidth: "1px",
		borderColor: "border.emphasized",
		bg: "bg.panel",
		color: "link",
		fontSize: "xs",
		fontWeight: "medium",
		fontStyle: "normal",
		verticalAlign: "baseline",
		cursor: "pointer",
		transition: "background-color 0.2s ease",
		_hover: { bg: "bg.muted" },
		"& > svg": { flex: "none" },
	},
});

/** A source tag that opens the source panel (§8.4). A tag with no passage says so. */
export function CitationChip({
	tag,
	source,
	onOpen,
}: {
	tag: string;
	source: ChipSource | undefined;
	onOpen: OnOpenSource;
}) {
	const isMissing = source === undefined || !source.has_passage;
	const isDocument = source?.source_kind === "document" || tag.startsWith("D");
	const details = isMissing
		? "source missing"
		: [source.title, source.year].filter((part) => part != null).join(", ");
	return (
		<Chip
			type="button"
			aria-label={`Source ${tag}${details === "" ? "" : `, ${details}`}`}
			onClick={(event) => onOpen(tag, event.currentTarget)}
			color={isMissing ? "caveat.fg" : "link"}
		>
			{isMissing ? (
				<TriangleAlert size={12} />
			) : isDocument ? (
				<Folder size={12} />
			) : (
				<FileText size={12} />
			)}
			{tag}
			{isMissing ? " source missing" : null}
		</Chip>
	);
}

export const REASONING = "reasoning, not a source";

/** The model's inference, not a cited passage: an icon, its words on hover (§8.2). */
export function ReasoningMark() {
	return (
		<Box
			as="span"
			role="img"
			aria-label={REASONING}
			title={REASONING}
			display="inline-flex"
			verticalAlign="middle"
			color="fg.muted"
			cursor="help"
		>
			<Sparkle size={12} aria-hidden="true" />
		</Box>
	);
}

/**
 * One claim (§8.2): evidence in plain text with its chips, or the model's
 * reasoning in italics, marked, and never with a chip.
 */
export function ClaimText({
	claim,
	sources,
	onOpen,
}: {
	claim: Claim;
	sources: readonly ChipSource[];
	onOpen: OnOpenSource;
}) {
	if (claim.support === "hypothesis") {
		return (
			<chakra.span fontStyle="italic">
				<MaskedText text={claim.text} isInline /> <ReasoningMark />
			</chakra.span>
		);
	}
	return (
		<span>
			<MaskedText text={claim.text} isInline />
			{claim.citations.map((citation) => (
				<CitationChip
					key={citation.tag}
					tag={citation.tag}
					source={sources.find((s) => s.tag === citation.tag)}
					onOpen={onOpen}
				/>
			))}
		</span>
	);
}

/** Several claims as one paragraph, in order: the bottom line. */
export function Claims({
	claims,
	sources,
	onOpen,
}: {
	claims: readonly Claim[];
	sources: readonly ChipSource[];
	onOpen: OnOpenSource;
}) {
	return (
		<Text>
			{claims.map((claim, index) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: claims keep the Writer's order and never move
				<span key={index}>
					{index === 0 ? null : " "}
					<ClaimText claim={claim} sources={sources} onOpen={onOpen} />
				</span>
			))}
		</Text>
	);
}
