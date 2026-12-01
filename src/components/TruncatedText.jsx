import React, { useLayoutEffect, useRef, useState } from "react";
import { Tooltip, Text } from "@chakra-ui/react";

/**
 * Text that never breaks the layout and shows the full value on hover when it is cut off.
 *
 * Modes:
 *  - default:        cut after `limit` characters ("Long proc...") with a tooltip.
 *  - wrap:           wrap freely (no truncation, no tooltip).
 *  - fit:            fill the available width and clip with "…" after `lines` line(s); the tooltip
 *                    appears only when the text is actually clipped (measured, so it adapts to the
 *                    screen size instead of a fixed character count).
 */
const TruncatedText = ({
  text,
  limit = 25,
  wrap = false,
  fit = false,
  lines = 1,
  tooltipPlacement = "bottom-start",
  ...props
}) => {
  const value = text == null ? "" : String(text);
  const ref = useRef(null);
  const [clipped, setClipped] = useState(false);

  useLayoutEffect(() => {
    if (!fit) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const check = () =>
      setClipped(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit, value, lines]);

  if (wrap) {
    return (
      <Text as="span" whiteSpace="normal" wordBreak="break-word" overflowWrap="anywhere" {...props}>
        {value}
      </Text>
    );
  }

  if (fit) {
    const clampProps =
      lines > 1
        ? { noOfLines: lines, wordBreak: "break-word" }
        : { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
    return (
      <Tooltip label={value} isDisabled={!clipped} hasArrow placement={tooltipPlacement} openDelay={200}>
        <Text
          ref={ref}
          display="block"
          minW={0}
          maxW="100%"
          cursor={clipped ? "help" : "inherit"}
          {...clampProps}
          {...props}
        >
          {value}
        </Text>
      </Tooltip>
    );
  }

  const isTruncated = value.length > limit;
  const displayText = isTruncated ? `${value.substring(0, limit)}...` : value;

  return (
    <Tooltip label={value} isDisabled={!isTruncated} hasArrow>
      <Text as="span" cursor={isTruncated ? "help" : "default"} whiteSpace="nowrap" {...props}>
        {displayText}
      </Text>
    </Tooltip>
  );
};

export default TruncatedText;
