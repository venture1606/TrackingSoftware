import React from 'react';
import {
  Box,
  Flex,
  Heading,
  Icon,
} from '@chakra-ui/react';
import { CopyIcon } from '@chakra-ui/icons';
import TruncatedText from './TruncatedText';

const HeaderSection = ({ title, description, children }) => {
  return (
    <Box 
      bg="white" 
      px={{ base: 3, md: 4 }} 
      py={{ base: 2.5, md: 3 }} 
      borderRadius="lg" 
      boxShadow="sm" 
      border="1px solid" 
      borderColor="gray.100"
      mb={3}
    >
      <Flex 
        direction={{ base: "column", md: "row" }} 
        alignItems={{ base: "flex-start", md: "center" }} 
        justifyContent="space-between"
        gap={{ base: 3, md: 4 }}
      >
        {/* Left Side: Title & Description with compact width */}
        <Box
          flex={{ base: "1 1 auto", md: "0 1 auto" }}
          w={{ base: "100%", md: "auto" }}
          maxW={{ base: "100%", md: "320px", lg: "380px", xl: "460px" }}
          minW={{ base: 0, md: "200px" }}
        >
          <Flex alignItems="center" gap={2.5}>
            <Box 
              p={2} 
              bg="blue.500" 
              borderRadius="md" 
              color="white"
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
            >
              <Icon as={CopyIcon} boxSize={4} />
            </Box>
            <Box minW={0} flex="1">
              {/* Full name on hover whenever it doesn't fit */}
              <Heading
                as="h1"
                size="md"
                color="gray.800"
                fontSize={{ base: "md", md: "lg" }}
                fontWeight="bold"
                lineHeight="short"
                minW={0}
              >
                <TruncatedText text={title} fit />
              </Heading>
              {description && (
                <TruncatedText text={description} fit color="gray.500" fontSize="xs" mt={0.5} />
              )}
            </Box>
          </Flex>
        </Box>

        {/* Right Side: Action controls toolbar */}
        <Flex 
          alignItems="center" 
          gap={2} 
          justifyContent={{ base: "flex-start", md: "flex-end" }} 
          flex="1"
          minW={0}
          overflowX="auto"
          pb={{ base: 2, md: 0 }}
          css={{
            '&::-webkit-scrollbar': {
              height: '4px',
            },
            '&::-webkit-scrollbar-thumb': {
              background: '#E2E8F0',
              borderRadius: '10px',
            },
          }}
        >
          {children}
        </Flex>
      </Flex>
    </Box>
  );
};

export default HeaderSection;
