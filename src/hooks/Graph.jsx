import React from "react"

import { Box, HStack, Stack, Text } from "@chakra-ui/react"
import { CartesianGrid, Legend, LineChart, Tooltip, XAxis, YAxis, Line as ReLine } from "recharts"

// Light enough to read on the dark chart panel
const LINE_COLORS = ["#4fd1c5", "#f6ad55", "#63b3ed", "#f687b3", "#faf089"]
const AXIS_COLOR = "#cbd5e0"

// Custom Tooltip (still reusable)
function CustomTooltip({ active, payload, label, xLabel }) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <Box w="40" rounded="sm" bg="white" p="3">
      <HStack>
        <span>{xLabel}: {label}</span>
      </HStack>
      <Stack>
        {payload.map((item) => (
          <HStack key={item.dataKey}>
            <Box boxSize="2" bg={item.color} />
            <Text textStyle="xl">{item.name}: {item.value}</Text>
          </HStack>
        ))}
      </Stack>
    </Box>
  )
}

// ✅ Reusable Graph component. series: [{ key, name }] — key is the field in each data row.
// xType "number" spaces the points by their x value; "category" spaces them evenly
function Graph({ data, series, xKey, xType = "category", xLabel = "X-Axis", yLabel = "Y-Axis" }) {
  return (
    <Box maxH="sm" className="GraphContainer">
      <LineChart width={500} height={300} data={data} margin={{ top: 5, right: 20, bottom: 25, left: 5 }}>
        <CartesianGrid stroke="#ccc" vertical={false} />
        <XAxis dataKey={xKey} type={xType} domain={["dataMin", "dataMax"]} stroke={AXIS_COLOR} label={{ value: xLabel, position: "bottom", fill: AXIS_COLOR }} />
        <YAxis stroke={AXIS_COLOR} label={{ value: yLabel, fill: AXIS_COLOR, position: "insideLeft", angle: -90, style: { textAnchor: "middle" } }} />
        <Tooltip content={<CustomTooltip xLabel={xLabel} />} />
        {series.length > 1 && <Legend verticalAlign="top" />}
        {series.map((item, i) => (
          <ReLine
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.name}
            stroke={LINE_COLORS[i % LINE_COLORS.length]}
            strokeWidth={2}
            dot={data.length === 1}
          />
        ))}
      </LineChart>
    </Box>
  )
}

export default Graph
