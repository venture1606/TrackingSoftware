import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Flex, HStack, VStack, Text, Select, Input, Spinner, Center, useToast } from "@chakra-ui/react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
} from "recharts";

import StatCard from "./StatCard";
import { getMaintenanceDepartmentDashboard } from "../../services/dashboard";
import { MAINTENANCE_INFO } from "../../utils/dashboardInfo";
import { toInputDate, formatEpochDate } from "../../utils/dateUtils";

const BLUE = "#155f82";
const startOfYear = () => `${new Date().getFullYear()}-01-01`;
const toStartEpoch = (d) => (d ? new Date(`${d}T00:00:00`).getTime() : undefined);
const toEndEpoch = (d) => (d ? new Date(`${d}T23:59:59.999`).getTime() : undefined);

/** Round dark-blue value badge */
const Badge = ({ children, size = "64px", fontSize = "xl" }) => (
  <Flex
    minW={size}
    h={size}
    px={3}
    borderRadius="full"
    bg={BLUE}
    color="white"
    align="center"
    justify="center"
    fontWeight="black"
    fontSize={fontSize}
    boxShadow="md"
  >
    {children}
  </Flex>
);

/** Green-bordered tile with a label and a round value */
const Tile = ({ label, value, sub }) => (
  <VStack w="100%" border="2px solid" borderColor="green.300" borderRadius="2xl" p={4} spacing={2}>
    <Text fontSize="sm" fontWeight="semibold" color="gray.700" textAlign="center" textTransform="uppercase">
      {label}
    </Text>
    <Badge size="80px" fontSize="2xl">
      {value ?? "—"}
    </Badge>
    {sub && (
      <Text fontSize="10px" color="gray.500" textAlign="center">
        {sub}
      </Text>
    )}
  </VStack>
);

/** Maintenance department dashboard: No. of machines, PM schedule due, KWH trend. */
function MaintenanceDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState(() => ({
    kwhGroupBy: "month",
    kwhStart: startOfYear(),
    kwhEnd: toInputDate(),
  }));
  const filtersRef = useRef(filters);

  const load = useCallback(
    async (f, first = false) => {
      if (first) setLoading(true);
      else setRefreshing(true);
      try {
        const res = await getMaintenanceDepartmentDashboard({
          kwhGroupBy: f.kwhGroupBy,
          kwhStart: toStartEpoch(f.kwhStart),
          kwhEnd: toEndEpoch(f.kwhEnd),
        });
        setData(res?.data || null);
      } catch (error) {
        toast({
          title: "Error loading maintenance dashboard",
          description: error?.response?.data?.message || error.message,
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    load(filtersRef.current, true);
  }, [load]);

  const update = (patch) => {
    const next = { ...filtersRef.current, ...patch };
    filtersRef.current = next;
    setFilters(next);
    load(next);
  };

  if (loading) {
    return (
      <Center h="240px">
        <Spinner color="blue.500" />
      </Center>
    );
  }

  const machines = data?.machines || {};
  const pm = data?.pm || {};
  const kwh = data?.kwh || {};

  return (
    <Flex wrap="wrap" gap={6}>
      {/* No. of machines */}
      <StatCard
        title="No. of Machines"
        info={MAINTENANCE_INFO.machines}
        dashboardKey="maintenance.machines"
        minWidth={{ base: "100%", sm: "240px" }}
        minH="auto"
      >
        <Tile label="No. of machine" value={machines.count ?? 0} sub="Machine List" />
      </StatCard>

      {/* PM schedule due */}
      <StatCard
        title="PM Schedule"
        info={MAINTENANCE_INFO.pmSchedule}
        dashboardKey="maintenance.pmSchedule"
        minWidth={{ base: "100%", sm: "300px" }}
        minH="auto"
      >
        <Tile label="PM schedule (due)" value={pm.count ?? 0} sub="STATUS OPEN · PLAN date reached" />
        {(pm.rows || []).length > 0 && (
          <VStack align="stretch" spacing={1} mt={3} maxH="160px" overflowY="auto">
            {pm.rows.map((r) => (
              <HStack key={r._id} justify="space-between" fontSize="xs" px={2} py={1} bg="orange.50" borderRadius="md">
                <Text fontWeight="semibold" noOfLines={1}>
                  {[r.machineId, r.machineName].filter(Boolean).join(" · ") || "—"}
                </Text>
                <Text color={r.daysOverdue > 0 ? "red.600" : "orange.600"} whiteSpace="nowrap">
                  {formatEpochDate(r.plan)} · {r.daysOverdue > 0 ? `${r.daysOverdue}d overdue` : "due today"}
                </Text>
              </HStack>
            ))}
          </VStack>
        )}
      </StatCard>

      {/* KWH trend */}
      <StatCard
        title="KWH Trend"
        info={MAINTENANCE_INFO.kwhTrend}
        dashboardKey="maintenance.kwhTrend"
        minWidth={{ base: "100%", lg: "600px" }}
        headerRight={
          <HStack spacing={2}>
            <Badge>{kwh.average ?? "—"}</Badge>
            <Text fontSize="xs" color="gray.600" fontWeight="semibold">
              KWH AVERAGE
            </Text>
          </HStack>
        }
      >
        <Flex gap={2} wrap="wrap" mb={4} align="center">
          <Select size="sm" w="120px" value={filters.kwhGroupBy} onChange={(e) => update({ kwhGroupBy: e.target.value })}>
            <option value="day">Date wise</option>
            <option value="month">Month wise</option>
            <option value="year">Year wise</option>
          </Select>
          <Input size="sm" type="date" w="145px" value={filters.kwhStart} onChange={(e) => update({ kwhStart: e.target.value })} />
          <Text fontSize="xs" color="gray.500">
            to
          </Text>
          <Input size="sm" type="date" w="145px" value={filters.kwhEnd} onChange={(e) => update({ kwhEnd: e.target.value })} />
          {refreshing && <Spinner size="sm" color="blue.500" />}
        </Flex>
        {(kwh.trend || []).length ? (
          <Box h="240px">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={kwh.trend} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="period" fontSize={10} />
                <YAxis fontSize={10} />
                <ChartTooltip contentStyle={{ fontSize: "12px" }} formatter={(v) => [v, "Average KWH/DAY"]} />
                <Line type="monotone" dataKey="kwh" name="Average KWH/DAY" stroke={BLUE} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        ) : (
          <Center h="200px">
            <Text color="gray.500" fontSize="sm">
              No KWH readings for this period.
            </Text>
          </Center>
        )}
        <Text fontSize="10px" color="gray.500" mt={2}>
          {kwh.records ? `Average of ${kwh.records} reading${kwh.records === 1 ? "" : "s"} (KWH/DAY)` : ""}
        </Text>
      </StatCard>
    </Flex>
  );
}

export default MaintenanceDashboard;
