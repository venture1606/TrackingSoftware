import React, { useMemo } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Button,
  Image,
  Text,
} from "@chakra-ui/react";
import { resolveFileUrl } from "../config/api";
import { isPdfFile } from "../utils/attachments";

const ImageCompo = ({ imageUrl, onClose }) => {
  const isFileObject = useMemo(() => 
    typeof imageUrl === "object" && imageUrl instanceof File, 
    [imageUrl]
  );

  const imageSrc = useMemo(() => {
    if (!imageUrl) return null;
    return isFileObject ? URL.createObjectURL(imageUrl) : resolveFileUrl(imageUrl);
  }, [imageUrl, isFileObject]);

  // PDFs (e.g. REPORT ATTACHMENT) can't be shown in an <img> — embed them instead
  const isPdf = useMemo(() => isPdfFile(imageUrl), [imageUrl]);

  const handleClose = () => {
    if (isFileObject && imageSrc) {
      URL.revokeObjectURL(imageSrc);
    }
    onClose();
  };

  if (!imageUrl) return null;

  return (
    <Modal isOpen={!!imageUrl} onClose={handleClose} size={isPdf ? "5xl" : "xl"} isCentered>
      <ModalOverlay bg="blackAlpha.300" />
      <ModalContent borderRadius="xl" overflow="hidden">
        <ModalHeader fontSize="md" fontWeight="bold" bg="gray.50" borderBottom="1px solid" borderColor="gray.100">
          {isPdf ? "Uploaded Document" : "Uploaded Image"}
        </ModalHeader>
        <ModalCloseButton top={3} />
        <ModalBody p={6} display="flex" justifyContent="center" alignItems="center">
          {imageSrc && isPdf ? (
            <iframe
              src={imageSrc}
              title="Uploaded document"
              style={{ width: "100%", height: "70vh", border: "none", borderRadius: "8px" }}
            />
          ) : imageSrc ? (
            <Image
              src={imageSrc}
              alt="Uploaded Preview"
              borderRadius="lg"
              maxH="70vh"
              objectFit="contain"
              boxShadow="lg"
            />
          ) : (
            <Text color="gray.500">Please reload to see the image</Text>
          )}
        </ModalBody>
        <ModalFooter bg="gray.50" borderTop="1px solid" borderColor="gray.100" gap={3}>
          {imageSrc && isPdf && (
            <Button
              as="a"
              href={imageSrc}
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              variant="outline"
              borderRadius="lg"
            >
              Open in new tab
            </Button>
          )}
          <Button size="sm" colorScheme="blue" onClick={handleClose} borderRadius="lg">
            Close
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ImageCompo;
