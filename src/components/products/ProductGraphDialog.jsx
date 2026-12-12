import React, { useState } from "react";
import {
  Button,
  IconButton,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useToast,
} from "@chakra-ui/react";
import { Icon } from "@iconify/react";

import Product from "../../services/Product";

const EMPTY_POINTS = 5;
const DEFAULT_AXIS = "Flow (GPM)";

// Saved graph → { names: one per column, rows: one array of cell texts per point }
// Column 0 is the flow (bottom axis); every other column is a line.
const toTable = ({ graph, graphAxis }) => {
  const lines = [
    { name: graphAxis?.name || DEFAULT_AXIS, data: graphAxis?.data || [] },
    ...(graph?.length ? graph : [{ name: "Pressure Drop", data: [] }]),
  ];
  const points = Math.max(...lines.map((line) => line.data.length)) || EMPTY_POINTS;
  return {
    names: lines.map((line) => line.name),
    rows: Array.from({ length: points }, (_, i) => lines.map((line) => String(line.data[i] ?? ""))),
  };
};

/**
 * Edit the pressure drop graph: a flow column, then one column per line; one row per point.
 * Mount it only while open. Saving with every value blank clears the graph.
 */
function ProductGraphDialog({ product, onClose }) {
  const toast = useToast();
  const { handleAddGraphData, loading } = Product();
  const [{ names, rows }, setTable] = useState(() => toTable(product));

  const warn = (text) => toast({ status: "warning", title: text, isClosable: true });

  const setName = (col, value) =>
    setTable((t) => ({ ...t, names: t.names.map((name, c) => (c === col ? value : name)) }));
  const setCell = (row, col, value) =>
    setTable((t) => ({
      ...t,
      rows: t.rows.map((cells, r) => (r === row ? cells.map((cell, c) => (c === col ? value : cell)) : cells)),
    }));
  const addPoint = () => setTable((t) => ({ ...t, rows: [...t.rows, t.names.map(() => "")] }));
  const removePoint = (row) => setTable((t) => ({ ...t, rows: t.rows.filter((_, r) => r !== row) }));
  const addLine = () =>
    setTable((t) => ({ names: [...t.names, ""], rows: t.rows.map((cells) => [...cells, ""]) }));
  const removeLine = (col) =>
    setTable((t) => ({
      names: t.names.filter((_, c) => c !== col),
      rows: t.rows.map((cells) => cells.filter((_, c) => c !== col)),
    }));

  const handleSave = async () => {
    const used = rows.filter((row) => row.some((cell) => cell.trim()));
    const flowName = names[0].trim();
    if (used.length && !flowName) return warn("Give the flow column a name");
    if (used.some((row) => !row[0].trim())) return warn(`Enter the ${flowName} for every point`);
    // The line is drawn in row order, so go from the lowest flow to the highest
    const points = [...used].sort((a, b) => Number(a[0]) - Number(b[0]));
    const flow = points.map((row) => Number(row[0]));
    const repeated = flow.find((value, i) => value === flow[i - 1]);
    if (repeated !== undefined) return warn(`${flowName} ${repeated} is entered twice`);

    const graph = [];
    for (let col = 1; col < names.length; col += 1) {
      const cells = points.map((row) => row[col].trim());
      while (cells.length && cells[cells.length - 1] === "") cells.pop(); // a line may stop early
      if (cells.length) {
        const name = names[col].trim();
        if (!name) return warn(`Give line ${col} a name`);
        // A blank in the middle would shift every later value to the wrong point
        const gap = cells.indexOf("");
        if (gap !== -1) return warn(`${name}: the value at ${flowName} ${flow[gap]} is empty`);
        graph.push({ name, data: cells.map(Number) });
      }
    }
    const longest = Math.max(0, ...graph.map((line) => line.data.length));
    if (longest < flow.length) return warn(`Enter a value at ${flowName} ${flow[longest]}`);
    const graphAxis = graph.length ? { name: flowName, data: flow } : undefined;
    const { ok } = await handleAddGraphData({ newData: { _id: product._id, graph, graphAxis } });
    if (ok) onClose(); // otherwise the error is shown as a toast; keep what was typed
    return undefined;
  };

  return (
    <Modal isOpen onClose={onClose} size="2xl" scrollBehavior="inside" closeOnOverlayClick={false} closeOnEsc={false}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Pressure drop graph</ModalHeader>
        <ModalCloseButton isDisabled={loading} />
        <ModalBody>
          <Text mb={3} fontSize="sm" color="gray.600">
            Each row is one point: enter the flow, then the pressure drop for each line. Leave everything blank to clear
            the graph.
          </Text>
          <TableContainer>
            <Table size="sm">
              <Thead>
                <Tr>
                  <Th>Point</Th>
                  {names.map((name, col) => (
                    <Th key={col} textTransform="none" minW="160px">
                      <div style={{ display: "flex", gap: 4 }}>
                        <Input
                          size="sm"
                          aria-label={col ? `Line ${col} name` : "Flow name"}
                          placeholder={col ? "Line name" : DEFAULT_AXIS}
                          value={name}
                          onChange={(e) => setName(col, e.target.value)}
                        />
                        {col > 0 && names.length > 2 && (
                          <IconButton
                            size="sm"
                            variant="ghost"
                            colorScheme="red"
                            aria-label={`Remove line ${col}`}
                            icon={<Icon icon="mdi:close" />}
                            onClick={() => removeLine(col)}
                          />
                        )}
                      </div>
                    </Th>
                  ))}
                  <Th />
                </Tr>
              </Thead>
              <Tbody>
                {rows.map((cells, row) => (
                  <Tr key={row}>
                    <Td>{row + 1}</Td>
                    {cells.map((cell, col) => (
                      <Td key={col}>
                        <Input
                          size="sm"
                          type="number"
                          step="any"
                          aria-label={`${col ? `Line ${col}` : "Flow"}, point ${row + 1}`}
                          value={cell}
                          onChange={(e) => setCell(row, col, e.target.value)}
                        />
                      </Td>
                    ))}
                    <Td>
                      <IconButton
                        size="sm"
                        variant="ghost"
                        colorScheme="red"
                        aria-label={`Remove point ${row + 1}`}
                        icon={<Icon icon="mdi:close" />}
                        isDisabled={rows.length === 1}
                        onClick={() => removePoint(row)}
                      />
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
          <Button mt={3} mr={3} size="sm" variant="outline" leftIcon={<Icon icon="mdi:plus" />} onClick={addPoint}>
            Add point
          </Button>
          <Button mt={3} size="sm" variant="outline" leftIcon={<Icon icon="mdi:plus" />} onClick={addLine}>
            Add line
          </Button>
        </ModalBody>
        <ModalFooter gap={3}>
          <Button variant="outline" onClick={onClose} isDisabled={loading}>Cancel</Button>
          <Button colorScheme="green" onClick={handleSave} isLoading={loading}>Save</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export default ProductGraphDialog;
