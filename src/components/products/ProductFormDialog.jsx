import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  FormControl,
  FormHelperText,
  FormLabel,
  IconButton,
  Image,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  SimpleGrid,
  Text,
  Textarea,
  Wrap,
  WrapItem,
  useToast,
} from "@chakra-ui/react";
import { Icon } from "@iconify/react";

import Product from "../../services/Product";
import { resolveFileUrl } from "../../config/api";
import { PRODUCT_SPECS, PRODUCT_STATUSES, STOCK_OPTIONS, MAX_PRODUCT_IMAGES, getProductImages } from "../../utils/product";

const IMAGE_TYPES = ["image/jpeg", "image/png"];
const TEXT_KEYS = ["name", "partNo", "description", ...PRODUCT_SPECS.map((s) => s.key)];
const ALL_KEYS = [...TEXT_KEYS, "status", "stockStatus", "deliveryDays", "rating"];

const toForm = (product) =>
  Object.fromEntries(ALL_KEYS.map((key) => [key, String(product?.[key] ?? "")]));

/**
 * Add / edit a product. Mount it only while open.
 * product: the product being edited, or null to add one under `category` / `subCategory`.
 * onSaved(product) runs after the product and its new photos are saved.
 */
function ProductFormDialog({ title, product = null, category, subCategory, onClose, onSaved }) {
  const toast = useToast();
  const { handleCreateProduct, handleUpdateProduct, handleUploadProductImages } = Product();

  const [form, setForm] = useState(() => toForm(product));
  // Saved photos are URL strings; new ones are { file, previewUrl } until they are uploaded
  const [saved, setSaved] = useState(() => getProductImages(product));
  const [added, setAdded] = useState([]);
  const [saving, setSaving] = useState(false);
  // Set once a new product is created, so a retry after a failed photo upload doesn't create it twice
  const [createdId, setCreatedId] = useState(null);

  const addedRef = useRef(added);
  addedRef.current = added;
  useEffect(() => () => addedRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)), []);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const warn = (text) => toast({ status: "warning", title: text, isClosable: true });

  const room = MAX_PRODUCT_IMAGES - saved.length - added.length;

  const handlePick = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = ""; // allow picking the same file again
    const images = picked.filter((f) => IMAGE_TYPES.includes(f.type));
    if (images.length < picked.length) warn("Only JPG and PNG photos can be added");
    if (images.length > room) warn(`A product can have up to ${MAX_PRODUCT_IMAGES} photos`);
    setAdded((prev) => [
      ...prev,
      ...images.slice(0, room).map((file) => ({ file, previewUrl: URL.createObjectURL(file) })),
    ]);
  };

  const removeAdded = (photo) => {
    URL.revokeObjectURL(photo.previewUrl);
    setAdded((prev) => prev.filter((p) => p !== photo));
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.partNo.trim()) return warn("Name and Part No are required");
    const days = form.deliveryDays.trim();
    if (days && !/^\d+$/.test(days)) return warn("Delivery must be a whole number of days");
    const rating = form.rating.trim();
    if (rating && !(Number(rating) >= 0 && Number(rating) <= 5)) return warn("Rating must be between 0 and 5");

    setSaving(true);
    try {
      const id = product?._id || createdId;
      let result = id
        ? await handleUpdateProduct(id, { ...form, images: saved })
        : await handleCreateProduct({ ...form, category, subCategory });
      if (!result.ok) return undefined; // the error is shown as a toast; keep what was typed
      if (!id) setCreatedId(result.data._id);

      if (added.length) {
        result = await handleUploadProductImages(result.data._id, added.map((p) => p.file));
        if (!result.ok) return undefined;
      }
      onSaved(result.data);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  // Photos failed after the product was created: closing must still refresh the list
  const handleClose = () => (createdId ? onSaved(null) : onClose());

  return (
    <Modal isOpen onClose={handleClose} size="4xl" scrollBehavior="inside" closeOnOverlayClick={false} closeOnEsc={false}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{title}</ModalHeader>
        <ModalCloseButton isDisabled={saving} />
        <ModalBody>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <FormControl isRequired>
              <FormLabel>Name</FormLabel>
              <Input value={form.name} onChange={set("name")} />
            </FormControl>
            <FormControl isRequired>
              <FormLabel>Model / Part No</FormLabel>
              <Input value={form.partNo} onChange={set("partNo")} />
            </FormControl>
            <FormControl>
              <FormLabel>Stock</FormLabel>
              <Select value={form.stockStatus} onChange={set("stockStatus")} placeholder="Not set">
                {STOCK_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel>Delivery (days)</FormLabel>
              <Input type="number" min={0} step={1} value={form.deliveryDays} onChange={set("deliveryDays")} />
            </FormControl>
            <FormControl>
              <FormLabel>Rating (0 to 5)</FormLabel>
              <Input type="number" min={0} max={5} step={0.5} value={form.rating} onChange={set("rating")} />
            </FormControl>
            <FormControl>
              <FormLabel>Status</FormLabel>
              <Select value={form.status} onChange={set("status")} placeholder="Not set">
                {PRODUCT_STATUSES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </FormControl>
          </SimpleGrid>

          <Box mt={5}>
            <Text fontWeight="medium" mb={2}>Photos</Text>
            <Wrap spacing={3}>
              {saved.map((url) => (
                <Photo key={url} src={resolveFileUrl(url)} onRemove={() => setSaved((prev) => prev.filter((u) => u !== url))} />
              ))}
              {added.map((photo) => (
                <Photo key={photo.previewUrl} src={photo.previewUrl} onRemove={() => removeAdded(photo)} />
              ))}
            </Wrap>
            <FormControl mt={3}>
              <input
                id="product-photos"
                type="file"
                accept={IMAGE_TYPES.join(",")}
                multiple
                hidden
                disabled={room <= 0}
                onChange={handlePick}
              />
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Icon icon="mdi:image-plus-outline" width="18" />}
                isDisabled={room <= 0}
                onClick={() => document.getElementById("product-photos")?.click()}
              >
                Add photos
              </Button>
              <FormHelperText>JPG or PNG, up to {MAX_PRODUCT_IMAGES} photos. The first one is shown first.</FormHelperText>
            </FormControl>
          </Box>

          <FormControl mt={5}>
            <FormLabel>Description</FormLabel>
            <Textarea value={form.description} onChange={set("description")} />
          </FormControl>

          <Text fontWeight="semibold" mt={6} mb={3}>Specification</Text>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            {PRODUCT_SPECS.map((spec) => (
              <FormControl key={spec.key}>
                <FormLabel>{spec.label}</FormLabel>
                <Input value={form[spec.key]} onChange={set(spec.key)} />
              </FormControl>
            ))}
          </SimpleGrid>
        </ModalBody>
        <ModalFooter gap={3}>
          <Button variant="outline" onClick={handleClose} isDisabled={saving}>Cancel</Button>
          <Button colorScheme="green" onClick={handleSave} isLoading={saving}>Save</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

const Photo = ({ src, onRemove }) => (
  <WrapItem position="relative">
    <Image src={src} alt="" boxSize="88px" objectFit="contain" border="1px solid" borderColor="gray.200" borderRadius="md" />
    <IconButton
      aria-label="Remove photo"
      icon={<Icon icon="mdi:close" width="14" />}
      size="xs"
      colorScheme="red"
      isRound
      position="absolute"
      top="-8px"
      right="-8px"
      onClick={onRemove}
    />
  </WrapItem>
);

export default ProductFormDialog;
