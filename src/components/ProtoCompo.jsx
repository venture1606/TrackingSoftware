import React from "react";
import {
  Box,
  Flex,
  Text,
  Button,
  IconButton,
  Select,
  Tooltip,
} from "@chakra-ui/react";
import { AddIcon } from "@chakra-ui/icons";
import DisabledWithTooltip from "./DisabledWithTooltip";
import { getAccessDeniedReason } from "../services/permissions";

// Copied from the parent NPD Register row by the server — shown read-only, not process steps
const IDENTITY_KEYS = ["ENQ NO", "PART", "FROM"];
const isIdentityKey = (key) => IDENTITY_KEYS.includes(String(key || "").trim().toUpperCase());

const ProtoCompo = ({
  nested,
  rows,
  isView,
  handleProtoInlineSave,
  colorCoordinatesProto,
  getStatusStyle,
  handleAddDataSave,
  DefaultTemplateForProtoProcess,
}) => {
  const gridTemplateColumns = "60px 1fr 200px";
  const addDeniedReason = getAccessDeniedReason({
    isView: !!isView,
    action: "create",
  });

  return (
    <Box 
      className="ProtoCompoContainer" 
      overflowX="auto" 
      maxW="100%" 
      p={4} 
      bg="#f8fafc" 
      borderRadius="xl"
      border="1px solid"
      borderColor="gray.100"
    >
      {/* Which enquiry this checklist belongs to (from NPD Register, read-only) */}
      {rows && rows.length > 0 && rows[0].some((c) => isIdentityKey(c.key)) && (
        <Flex gap={3} mb={4} flexWrap="wrap">
          {IDENTITY_KEYS.map((key) => {
            const cell = rows[0].find((c) => String(c.key).trim().toUpperCase() === key);
            if (!cell) return null;
            return (
              <Tooltip key={key} label="From the NPD Register row — edit it there" hasArrow>
                <Box bg="white" border="1px solid" borderColor="gray.200" borderRadius="lg" px={4} py={2} minW="140px">
                  <Text fontSize="10px" fontWeight="800" color="gray.500" letterSpacing="wider">
                    {key}
                  </Text>
                  <Text fontSize="sm" fontWeight="600" color="gray.800">
                    {cell.value || "—"}
                  </Text>
                </Box>
              </Tooltip>
            );
          })}
        </Flex>
      )}

      {/* Header Row */}
      <Box 
        display="grid" 
        gridTemplateColumns={gridTemplateColumns} 
        gap={4} 
        mb={4} 
        px={4} 
        minW="fit-content"
        bg="gray.100"
        borderRadius="lg"
      >
        <Text 
          fontWeight="800" 
          color="gray.600" 
          fontSize="xs" 
          textTransform="uppercase" 
          textAlign="center" 
          py={3}
          letterSpacing="wider"
        >
          SL.NO
        </Text>
        <Text 
          fontWeight="800" 
          color="gray.600" 
          fontSize="xs" 
          textTransform="uppercase"
          textAlign="left"
          py={3}
          letterSpacing="wider"
        >
          PROCESS
        </Text>
        <Text 
          fontWeight="800" 
          color="gray.600" 
          fontSize="xs" 
          textTransform="uppercase"
          textAlign="center"
          py={3}
          letterSpacing="wider"
        >
          STATUS
        </Text>
      </Box>

      {/* Data Rows */}
      {rows && rows.length > 0 ? (
        <Box minW="fit-content" px={2}>
          {rows.map((row, rowIdx) => (
            <React.Fragment key={rowIdx}>
              {row.map((cell, colIdx) => {
                // Identity columns are shown above, not as steps; colIdx stays the real index for saving
                if (isIdentityKey(cell.key)) return null;
                const stepKeys = row.filter((c) => !isIdentityKey(c.key));
                const slNo =
                  rowIdx * stepKeys.length + stepKeys.findIndex((c) => c === cell) + 1;
                const { badgeColor, textColor, dotColor } = getStatusStyle(cell.value);

                return (
                  <Box 
                    key={`${rowIdx}-${colIdx}`}
                    display="grid" 
                    gridTemplateColumns={gridTemplateColumns} 
                    gap={4} 
                    bg="white" 
                    py={3} 
                    px={4} 
                    mb={2}
                    borderRadius="lg" 
                    boxShadow="sm" 
                    border="1px solid"
                    borderColor="gray.50"
                    alignItems="center"
                    _hover={{ boxShadow: "md", borderColor: "blue.100" }}
                    transition="all 0.2s"
                  >
                    {/* SL.NO */}
                    <Text fontSize="sm" fontWeight="bold" color="gray.500" textAlign="center">
                      {String(slNo).padStart(2, '0')}
                    </Text>

                    {/* PROCESS NAME */}
                    <Text fontSize="sm" fontWeight="600" color="gray.700">
                      {cell.key}
                    </Text>

                    {/* STATUS SELECT */}
                    <Box>
                      {isView ? (
                        <Flex align="center" gap={2} justify="center">
                           <Box
                              display="inline-flex"
                              alignItems="center"
                              px={4}
                              py={1.5}
                              borderRadius="full"
                              bg={badgeColor}
                              border="1px solid"
                              borderColor={badgeColor === "#fff" ? "gray.200" : badgeColor}
                              color={textColor}
                              fontSize="xs"
                              fontWeight="bold"
                              whiteSpace="nowrap"
                              shadow="sm"
                            >
                              <Box
                                w="6px"
                                h="6px"
                                borderRadius="50%"
                                bg={dotColor}
                                mr={2}
                              />
                              {cell.value || "Pending"}
                            </Box>
                        </Flex>
                      ) : (
                        <Select
                          size="sm"
                          value={cell.value || ""}
                          onChange={(e) => handleProtoInlineSave(e.target.value, rowIdx, colIdx)}
                          borderRadius="md"
                          bg="white"
                          fontSize="xs"
                          fontWeight="600"
                          cursor="pointer"
                          focusBorderColor="blue.400"
                          borderColor={badgeColor}
                          borderWidth="1px"
                          _focus={{ boxShadow: "none" }}
                        >
                          <option value="">Select Status</option>
                          {colorCoordinatesProto.map((option) => (
                            <option key={option.label} value={option.label}>
                              {option.label}
                            </option>
                          ))}
                        </Select>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </React.Fragment>
          ))}
        </Box>
      ) : (
        <Flex direction="column" align="center" justify="center" py={20} bg="white" borderRadius="xl" border="1px dashed" borderColor="gray.300">
          <Text color="gray.500" mb={4} fontWeight="medium">No Proto Model data found. Start by creating the page.</Text>
          <DisabledWithTooltip isDisabled={!!isView} label={addDeniedReason}>
            <Button
              leftIcon={<AddIcon />}
              colorScheme="blue"
              variant="solid"
              px={8}
              borderRadius="lg"
              onClick={
                isView
                  ? undefined
                  : () => handleAddDataSave(DefaultTemplateForProtoProcess)
              }
              isDisabled={!!isView}
              pointerEvents={isView ? "none" : "auto"}
              boxShadow="lg"
              _hover={
                isView
                  ? undefined
                  : { transform: "translateY(-2px)", boxShadow: "xl" }
              }
            >
              Init Proto Model
            </Button>
          </DisabledWithTooltip>
        </Flex>
      )}
    </Box>
  );
};

export default ProtoCompo;
