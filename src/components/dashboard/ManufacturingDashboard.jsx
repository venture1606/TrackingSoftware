import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Box,
  Flex,
  HStack,
  VStack,
  Text,
  Select,
  Input,
  Spinner,
  Center,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  useToast,
} from "@chakra-ui/react";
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
import GaugeChart from "./GaugeChart";
import DonutChart from "./DonutChart";
import { getManufacturingDepartmentDashboard } from "../../services/dashboard";
import { MANUFACTURING_INFO } from "../../utils/dashboardInfo";
import { toInputDate, formatEpochDate } from "../../utils/dateUtils";

const BLUE = "#155f82";
const thisYear = () => String(new Date().getFullYear());
const startOfYear = () => `${new Date().getFullYear()}-01-01`;
const toStartEpoch = (d) => (d ? new Date(`${d}T00:00:00`).getTime() : undefined);
const toEndEpoch = (d) => (d ? new Date(`${d}T23:59:59.999`).getTime() : undefined);

/** Round dark-blue value badge (as in the screenshot) */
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
  <VStack flex="1 1 150px" border="2px solid" borderColor="green.300" borderRadius="2xl" p={4} spacing={2}>
    <Text fontSize="sm" fontWeight="semibold" color="gray.700" textAlign="center" textTransform="uppercase">
      {label}
    </Text>
    <Badge size="72px" fontSize="2xl">
      {value ?? "—"}
    </Badge>
    {sub && (
      <Text fontSize="10px" color="gray.500" textAlign="center">
        {sub}
      </Text>
    )}
  </VStack>
);

const GroupBySelect = ({ value, onChange }) => (
  <Select size="sm" w="120px" value={value} onChange={(e) => onChange(e.target.value)}>
    <option value="day">Date wise</option>
    <option value="month">Month wise</option>
    <option value="year">Year wise</option>
  </Select>
);

const DateRange = ({ start, end, onChange }) => (
  <HStack spacing={1}>
    <Input size="sm" type="date" w="145px" value={start} onChange={(e) => onChange({ start: e.target.value, end })} />
    <Text fontSize="xs" color="gray.500">
      to
    </Text>
    <Input size="sm" type="date" w="145px" value={end} onChange={(e) => onChange({ start, end: e.target.value })} />
  </HStack>
);

const MODE_LABEL = { all: "All time", day: "Date", month: "Month", year: "Year" };
const defaultValueFor = (mode) =>
  mode === "day" ? toInputDate() : mode === "month" ? toInputDate().slice(0, 7) : mode === "year" ? thisYear() : "";

/**
 * Filter by Date / Month / Year: a mode select plus the matching input.
 * Sends { mode, value }: day "YYYY-MM-DD", month "YYYY-MM", year "YYYY", all "".
 */
const PeriodFilter = ({ mode, value, onChange, years = [], modes = ["all", "day", "month", "year"] }) => {
  const yearOptions = [...new Set([thisYear(), ...years.map(String)])].sort((a, b) => b - a);
  return (
    <HStack spacing={1}>
      <Select
        size="sm"
        w="100px"
        value={mode}
        onChange={(e) => onChange({ mode: e.target.value, value: defaultValueFor(e.target.value) })}
      >
        {modes.map((m) => (
          <option key={m} value={m}>
            {MODE_LABEL[m]}
          </option>
        ))}
      </Select>
      {mode === "day" && (
        <Input size="sm" type="date" w="150px" value={value} onChange={(e) => e.target.value && onChange({ mode, value: e.target.value })} />
      )}
      {mode === "month" && (
        <Input size="sm" type="month" w="150px" value={value} onChange={(e) => e.target.value && onChange({ mode, value: e.target.value })} />
      )}
      {mode === "year" && (
        <Select size="sm" w="95px" value={value} onChange={(e) => onChange({ mode, value: e.target.value })}>
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      )}
    </HStack>
  );
};

const TrendChart = ({ data, dataKey, name, unit = "" }) =>
  (data || []).length ? (
    <Box h="230px">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="period" fontSize={10} />
          <YAxis fontSize={10} />
          <ChartTooltip contentStyle={{ fontSize: "12px" }} formatter={(v) => [`${v}${unit}`, name]} />
          <Line type="monotone" dataKey={dataKey} name={name} stroke={BLUE} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  ) : (
    <Center h="200px">
      <Text color="gray.500" fontSize="sm">
        No data for this period.
      </Text>
    </Center>
  );

const STAGE_COLUMNS = [
  ["rm", "RM"],
  ["incomingInspection", "Incoming Inspection"],
  ["outProcess", "Out Process"],
  ["machining", "Machining"],
  ["assembly", "Assembly"],
];

const StageCell = ({ value }) => {
  const done = String(value || "").trim().toLowerCase() === "completed";
  return (
    <Td px={2} py={2}>
      <Box
        as="span"
        px={2}
        py={0.5}
        borderRadius="full"
        fontSize="10px"
        fontWeight="bold"
        whiteSpace="nowrap"
        bg={done ? "green.100" : "orange.100"}
        color={done ? "green.700" : "orange.700"}
      >
        {value || "Not started"}
      </Box>
    </Td>
  );
};

const PendingPlanTable = ({ rows }) =>
  rows.length ? (
    <Box maxH="340px" overflow="auto" border="1px solid" borderColor="gray.100" borderRadius="md">
      <Table size="sm">
        <Thead bg={BLUE} position="sticky" top={0} zIndex={1}>
          <Tr>
            {["Plan No", "Part No", "Part Name", "Plan Qty", ...STAGE_COLUMNS.map(([, l]) => l)].map((h) => (
              <Th key={h} color="white" fontSize="10px" px={2} py={2} whiteSpace="nowrap">
                {h}
              </Th>
            ))}
          </Tr>
        </Thead>
        <Tbody>
          {rows.map((r, i) => (
            <Tr key={r._id || i} bg={i % 2 ? "gray.50" : "white"}>
              <Td px={2} py={2} fontSize="11px" fontWeight="semibold" whiteSpace="nowrap" title={r.date ? formatEpochDate(r.date) : ""}>
                {r.planNo || "—"}
              </Td>
              <Td px={2} py={2} fontSize="11px">
                {r.partNo || "—"}
              </Td>
              <Td px={2} py={2} fontSize="11px">
                {r.partName || "—"}
              </Td>
              <Td px={2} py={2} fontSize="11px" isNumeric>
                {r.planQty}
              </Td>
              {STAGE_COLUMNS.map(([k]) => (
                <StageCell key={k} value={r[k]} />
              ))}
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  ) : (
    <Center h="160px">
      <Text color="gray.500" fontSize="sm">
        No pending production plans for this period.
      </Text>
    </Center>
  );

const fmt = (n, suffix = "") => (n === null || n === undefined ? "—" : `${n}${suffix}`);
const oeeColor = (v) => (v > 65 ? "#38A169" : v > 45 ? "#ECC94B" : "#E53E3E");

/** Manufacturing department dashboard (Production): OEE, rejection, open actions, dispatch, machine performance, plan. */
function ManufacturingDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState(() => ({
    oeeGroupBy: "month",
    oeeStart: startOfYear(),
    oeeEnd: toInputDate(),
    oeeMode: "year",
    oeeValue: thisYear(),
    rejMode: "year",
    rejValue: thisYear(),
    dispGroupBy: "month",
    dispStart: startOfYear(),
    dispEnd: toInputDate(),
    dispPart: "",
    mpStart: startOfYear(),
    mpEnd: toInputDate(),
    planMode: "year",
    planValue: thisYear(),
  }));
  const filtersRef = useRef(filters);

  const load = useCallback(
    async (f, first = false) => {
      if (first) setLoading(true);
      else setRefreshing(true);
      try {
        const res = await getManufacturingDepartmentDashboard({
          oeeGroupBy: f.oeeGroupBy,
          oeeStart: toStartEpoch(f.oeeStart),
          oeeEnd: toEndEpoch(f.oeeEnd),
          oeeMode: f.oeeMode,
          oeeValue: f.oeeValue || undefined,
          rejMode: f.rejMode,
          rejValue: f.rejValue || undefined,
          dispGroupBy: f.dispGroupBy,
          dispStart: toStartEpoch(f.dispStart),
          dispEnd: toEndEpoch(f.dispEnd),
          dispPart: f.dispPart || undefined,
          mpStart: toStartEpoch(f.mpStart),
          mpEnd: toEndEpoch(f.mpEnd),
          planMode: f.planMode,
          planValue: f.planValue || undefined,
        });
        setData(res?.data || null);
      } catch (error) {
        toast({
          title: "Error loading manufacturing dashboard",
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

  const years = data?.years || [];
  const oee = data?.oee || {};
  const rej = data?.rejection || {};
  const disp = data?.dispatch || {};
  const mp = data?.machine || {};
  const plan = data?.plan || {};
  const planChart = [
    { name: "Dispatched", value: plan.dispatchedQty || 0 },
    { name: "Remaining", value: plan.remainingQty || 0 },
  ];

  return (
    <Flex wrap="wrap" gap={6}>
      {refreshing && (
        <Box position="fixed" top="90px" right="30px" zIndex={10}>
          <Spinner size="sm" color="blue.500" />
        </Box>
      )}

      {/* 1. OEE trend */}
      <StatCard
        title="OEE Trend"
        info={MANUFACTURING_INFO.oeeTrend}
        dashboardKey="manufacturing.oeeTrend"
        minWidth={{ base: "100%", lg: "520px" }}
      >
        <Flex gap={2} wrap="wrap" mb={4} align="center">
          <GroupBySelect value={filters.oeeGroupBy} onChange={(v) => update({ oeeGroupBy: v })} />
          <DateRange
            start={filters.oeeStart}
            end={filters.oeeEnd}
            onChange={({ start, end }) => update({ oeeStart: start, oeeEnd: end })}
          />
        </Flex>
        <TrendChart data={oee.trend} dataKey="oee" name="Average OEE" unit="%" />
      </StatCard>

      {/* 2. Overall OEE */}
      <StatCard
        title="Overall OEE"
        info={MANUFACTURING_INFO.averageOEE}
        dashboardKey="manufacturing.averageOEE"
        minWidth={{ base: "100%", md: "320px" }}
        headerRight={
          <PeriodFilter
            mode={filters.oeeMode}
            value={filters.oeeValue}
            years={years}
            modes={["all", "month", "year"]}
            onChange={({ mode, value }) => update({ oeeMode: mode, oeeValue: value })}
          />
        }
      >
        <GaugeChart value={oee.average || 0} max={100} label="Overall Efficiency" color={oeeColor(oee.average || 0)} />
        <Text fontSize="xs" color="gray.500" textAlign="center">
          {oee.records ? `Average of ${oee.records} production report${oee.records === 1 ? "" : "s"}` : "No production reports in this period"}
        </Text>
      </StatCard>

      {/* 3. Rejection rate */}
      <StatCard
        title="Rejection Rate"
        info={MANUFACTURING_INFO.rejection}
        dashboardKey="manufacturing.rejection"
        minWidth={{ base: "100%", md: "300px" }}
      >
        <Flex mb={4} justify="center">
          <PeriodFilter
            mode={filters.rejMode}
            value={filters.rejValue}
            years={years}
            onChange={({ mode, value }) => update({ rejMode: mode, rejValue: value })}
          />
        </Flex>
        <VStack spacing={3}>
          <Badge size="120px" fontSize="3xl">
            {fmt(rej.rate, "%")}
          </Badge>
          <Text fontSize="xs" color="gray.500" textAlign="center">
            {rej.rejectQty || 0} rejected of {rej.actualQty || 0} produced
          </Text>
        </VStack>
      </StatCard>

      {/* 4. Action Taken open */}
      <StatCard
        title="Action Taken"
        info={MANUFACTURING_INFO.actionOpen}
        dashboardKey="manufacturing.actionOpen"
        minWidth={{ base: "100%", sm: "220px" }}
      >
        <Tile label="Action plan (open)" value={data?.actionOpen?.count ?? 0} sub="ACTION PLAN STATUS = OPEN" />
      </StatCard>

      {/* 5. Rework open */}
      <StatCard
        title="Rework Status"
        info={MANUFACTURING_INFO.rework}
        dashboardKey="manufacturing.rework"
        minWidth={{ base: "100%", sm: "220px" }}
      >
        <Tile label="Rework (open)" value={data?.reworkOpen?.count ?? 0} sub="RR STATUS = OPEN" />
      </StatCard>

      {/* 6. Dispatch */}
      <StatCard
        title="Dispatch"
        info={MANUFACTURING_INFO.dispatch}
        dashboardKey="manufacturing.dispatch"
        minWidth={{ base: "100%", lg: "560px" }}
        headerRight={<Badge>{disp.totalQty ?? 0}</Badge>}
      >
        <Flex gap={2} wrap="wrap" mb={4} align="center">
          <GroupBySelect value={filters.dispGroupBy} onChange={(v) => update({ dispGroupBy: v })} />
          <DateRange
            start={filters.dispStart}
            end={filters.dispEnd}
            onChange={({ start, end }) => update({ dispStart: start, dispEnd: end })}
          />
          <Select size="sm" w="150px" value={filters.dispPart} onChange={(e) => update({ dispPart: e.target.value })}>
            <option value="">All parts</option>
            {(disp.parts || []).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </Flex>
        <TrendChart data={disp.trend} dataKey="qty" name="Dispatched qty" />
      </StatCard>

      {/* 7. Machine performance */}
      <StatCard
        title="Machine Performance"
        info={MANUFACTURING_INFO.settings}
        dashboardKey="manufacturing.settings"
        minWidth={{ base: "100%", lg: "560px" }}
        headerRight={
          <DateRange
            start={filters.mpStart}
            end={filters.mpEnd}
            onChange={({ start, end }) => update({ mpStart: start, mpEnd: end })}
          />
        }
      >
        <Flex gap={4} wrap="wrap">
          <Tile label="Average setting time" value={fmt(mp.avgSettingTime)} sub={`Settings · ${mp.settingsCount || 0} records · minutes`} />
          <Tile label="Average setup loss" value={fmt(mp.avgSetupLoss)} sub="Settings · SET UP LOSS" />
          <Tile label="Average break hour" value={fmt(mp.avgBreakHour)} sub={`Break Hour · ${mp.breakCount || 0} records · minutes`} />
        </Flex>
      </StatCard>

      {/* 8. Production plan vs dispatch */}
      <StatCard
        title="Production Plan vs Dispatch"
        info={MANUFACTURING_INFO.planProgress}
        dashboardKey="manufacturing.planProgress"
        minWidth={{ base: "100%", md: "340px" }}
      >
        <Flex mb={2} justify="center">
          <PeriodFilter
            mode={filters.planMode}
            value={filters.planValue}
            years={years}
            onChange={({ mode, value }) => update({ planMode: mode, planValue: value })}
          />
        </Flex>
        {plan.planQty ? (
          <>
            <DonutChart data={planChart} height={220} />
            <Text fontSize="xs" color="gray.600" textAlign="center">
              Plan qty {plan.planQty} · Dispatched {plan.dispatchedQty} · Remaining {plan.remainingQty}
            </Text>
          </>
        ) : (
          <Center h="200px">
            <Text color="gray.500" fontSize="sm">
              No production plans for this period.
            </Text>
          </Center>
        )}
      </StatCard>

      {/* 9. Pending production plans */}
      <StatCard
        title="Production Plan Pendings"
        info={MANUFACTURING_INFO.planPending}
        dashboardKey="manufacturing.planPending"
        minWidth={{ base: "100%", lg: "640px" }}
        headerRight={
          <HStack spacing={3}>
            {/* Same period as Plan vs Dispatch (shared filter) */}
            <PeriodFilter
              mode={filters.planMode}
              value={filters.planValue}
              years={years}
              onChange={({ mode, value }) => update({ planMode: mode, planValue: value })}
            />
            <Badge>{plan.pendingCount ?? 0}</Badge>
          </HStack>
        }
      >
        <PendingPlanTable rows={plan.pendingRows || []} />
      </StatCard>
    </Flex>
  );
}

export default ManufacturingDashboard;
