import { useState } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";

import { setProducts, setSingleProduct } from "../redux/slices/product";
import { setMessage } from "../redux/slices/common";
import { PRODUCT_URL } from "../config/api";

function Product() {
  const URL = PRODUCT_URL;

  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);

  // filters: { category, subCategory } — only the products placed at that node
  const handleGetAllProducts = async (filters = {}) => {
    setLoading(true);
    try {
      // Fetch products from API
      const response = await axios.get(`${URL}/all`, { params: filters });
      dispatch(setProducts(response.data.data));
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGetSingleProduct = async (id) => {
    setLoading(true);
    try {
      const response = await axios.get(`${URL}/${id}`);
      dispatch(setSingleProduct(response.data.data));
    } catch (error) {
      console.error("Error fetching product:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (productData) => {
    setLoading(true);
    try {
      const response = await axios.post(`${URL}/create`, productData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      dispatch(
        setMessage({
          status: "success",
          description: "Product created successfully!",
          message: `${response.data.data.name || "productName"} has been created.`,
        }),
      );
      return { ok: true, data: response.data.data };
    } catch (error) {
      console.error("Error creating product:", error);
      const message = error?.response?.data?.message || error.message;
      dispatch(
        setMessage({
          status: "error",
          description: "Product was not created",
          message,
        }),
      );
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProduct = async (id, productData) => {
    setLoading(true);
    try {
      const response = await axios.put(`${URL}/${id}`, productData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      return { ok: true, data: response.data.data };
    } catch (error) {
      console.error("Error updating product:", error);
      const message = error?.response?.data?.message || error.message;
      dispatch(setMessage({ status: "error", description: "Product was not saved", message }));
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  };

  // Adds photos to a saved product (files: File[])
  const handleUploadProductImages = async (id, files) => {
    setLoading(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("images", file));
      const response = await axios.post(`${URL}/images/${id}`, formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      return { ok: true, data: response.data.data };
    } catch (error) {
      console.error("Error uploading product images:", error);
      const message = error?.response?.data?.message || error.message;
      dispatch(setMessage({ status: "error", description: "Photos were not uploaded", message }));
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    setLoading(true);
    try {
      const response = await axios.delete(`${URL}/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      dispatch(
        setMessage({
          status: "success",
          description: "Product deleted successfully!",
          message: `${response.data.data.name || "productName"} has been deleted.`,
        }),
      );
    } catch (error) {
      console.error("Error deleting product:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddGraphData = async ({ newData }) => {
    setLoading(true);
    try {
      const response = await axios.post(
        `${URL}/graph/${newData._id}`,
        { graph: newData.graph, graphAxis: newData.graphAxis },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );
      dispatch(setSingleProduct(response.data.data));
      return { ok: true, data: response.data.data };
    } catch (error) {
      console.error("Error adding graph data:", error);
      const message = error?.response?.data?.message || error.message;
      dispatch(setMessage({ status: "error", description: "Graph data was not saved", message }));
      return { ok: false, message };
    } finally {
      setLoading(false);
    }
  };

  return {
    handleGetAllProducts,
    handleGetSingleProduct,
    handleCreateProduct,
    handleUpdateProduct,
    handleUploadProductImages,
    handleDeleteProduct,
    handleAddGraphData,
    loading,
  };
}

export default Product;
