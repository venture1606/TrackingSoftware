import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useDispatch } from "react-redux";
import { setMessage } from "../redux/slices/common";
import { setGroupItem, setSelectOptionsArray } from "../redux/slices/auth";
import { useEffect } from "react";
import { PROCESS_URL } from "../config/api";
import ItemsData from "../utils/ItemsData.json";

// Quotation List QL STATUS options — one list (ItemsData.SelectOptionsArray), also used by BulkDialog
const QL_STATUS_OPTIONS =
  (ItemsData.SelectOptionsArray || []).find((o) => o.key === "QL STATUS")?.value || [];

const URL = PROCESS_URL;

const getAuthHeaders = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

export const useAllProcesses = (enabled = true) => {
  return useQuery({
    queryKey: ["allProcesses"],
    queryFn: async () => {
      const response = await axios.get(`${URL}/all`, getAuthHeaders());
      return response.data.data;
    },
    enabled,
  });
};

export const useProcessById = (id) => {
  return useQuery({
    queryKey: ["process", id],
    queryFn: async () => {
      const response = await axios.get(`${URL}/${id}`, getAuthHeaders());
      return response.data.data;
    },
    enabled: !!id,
  });
};

export const useProcessesByDepartmentId = (departmentId) => {
  return useQuery({
    queryKey: ["processesByDepartment", departmentId],
    queryFn: async () => {
      const response = await axios.get(
        `${URL}/department/${departmentId}`,
        getAuthHeaders(),
      );
      return response.data.data;
    },
    enabled: !!departmentId,
  });
};

export const useProcessHistory = (id) => {
  return useQuery({
    queryKey: ["processHistory", id],
    queryFn: async () => {
      const response = await axios.get(
        `${URL}/history/${id}`,
        getAuthHeaders(),
      );
      return response.data.data;
    },
    enabled: !!id,
  });
};

export const useProcessRowHistory = (id, rowId) => {
  return useQuery({
    queryKey: ["processRowHistory", id, rowId],
    queryFn: async () => {
      const response = await axios.get(
        `${URL}/history/${id}/${rowId}`,
        getAuthHeaders(),
      );
      return response.data.data;
    },
    enabled: !!id && !!rowId,
  });
};

export const useSearchSelectOptions = () => {
  const dispatch = useDispatch();

  // This one is a bit different as it dispatches to redux store for global options.
  // We can treat it as a query that updates redux on success.
  const query = useQuery({
    queryKey: ["searchSelectOptions"],
    queryFn: async () => {
      const response = await axios.get(`${URL}/search`, getAuthHeaders());
      return response.data;
    },
    refetchOnWindowFocus: false,
  });

  const { data } = query;

  useEffect(() => {
    if (data) {
      const dynamicOptions = data.data; // [{ key: 'partNo', value: [...] }, ...]
      dispatch(
        setGroupItem({
          groupOfItems: data.groupOfItems,
          groupOfItemList: data.groupOfItemList,
          groupOfVendorList: data.groupOfVendorList,
          groupOfCustomerList: data.groupOfCustomerList,
          // Production Report PART NO ↔ PART NAME pairs (ItemsData.ProcessGroups["MR/R/002"])
          groupOfReportParts: data.groupOfReportParts || [],
        }),
      );

      // Hardcoded array logic from original file
      const selectOptionsArray = [
        { key: "MOVE TO", value: ["Scrap", "Rework"] },
        { key: "ACTION PLAN STATUS", value: ["OPEN", "CLOSED"] },
        { key: "ACTION TAKEN", value: ["YES", "NO"] },
        {
          key: "RM",
          value: ["Planning", "In Progress", "Pending", "Completed"],
        },
        {
          key: "INCOMING INSPECTION",
          value: ["In Progress", "Pending", "Completed"],
        },
        { key: "MACHINE", value: ["In Progress", "Pending", "Completed"] },
        { key: "OUT PROCESS", value: ["In Progress", "Pending", "Completed"] },
        { key: "ASSEMBLY", value: ["In Progress", "Pending", "Completed"] },
        {
          key: "PR-STATUS",
          value: ["Under Process", "Completed", "Next Setting"],
        },
        { key: "CALIBRATION", value: ["DONE", "DUE"] },
        { key: "INSTRUMENTS-STATUS", value: ["Active", "Not Using"] },
        { key: "INSPECTION-STATUS", value: ["Pending", "Done"] },
        { key: "DIMENSION", value: ["Okay", "Not Okay"] },
        { key: "DEFECT FOUND", value: ["Yes", "No"] },
        { key: "SHORT QUANITY", value: ["Yes", "No"] },
        { key: "ITEM CHANGED", value: ["Yes", "No"] },
        { key: "REPORT RECEIVED", value: ["Yes", "No"] },
        { key: "CCR STATUS", value: ["OPEN", "CLOSED"] },
        {
          key: "STATUS OF SETTINGS",
          value: ["Under Process", "Completed"],
        },
        { key: "QL STATUS", value: [...QL_STATUS_OPTIONS] },
        { key: "PSR STATUS", value: ["OPEN", "CLOSED"] },
        {
          key: "TRIAL STATUS",
          value: ["WAITING FOR ORDER", "ORDER CONFIRMED", "PRODUCT FAILED"],
        },
        { key: "PR STATUS", value: ["PENDING", "CLOSED"] },
        {
          key: "QC QUALITY INSPECTION",
          value: ["Move to Inspection", "Inspection Done"],
        },
        { key: "PAYMENT", value: ["OPEN", "CLOSED"] },
        { key: "CR STATUS", value: ["OPEN", "CLOSED"] },
        { key: "MHC STATUS", value: ["OPEN", "CLOSED"] },
        { key: "AUDIT STATUS", value: ["OPEN", "CLOSED"] },
        { key: "CR-STATUS", value: ["ACTIVE", "INACTIVE"] },
        { key: "CL STATUS", value: ["ACTIVE", "INACTIVE"] },
        { key: "RR STATUS", value: ["OPEN", "CLOSED"] },
        { key: "REVISION STATUS", value: ["INREVISION", "REVISED"] },
        { key: "ORDER STATUS", value: ["OPEN", "CLOSED"] },
        {
          key: "FR STATUS",
          value: [
            "ENQUIRY",
            "REGULAR VISIT",
            "ORDER CONFIRM",
            "NEW PROJECTS",
            "COMPLAINT",
            "NEW CUSTOMER",
          ],
        },
        {
          key: "NPD STATUS",
          value: [
            "Not Feasible",
            "Waiting For Order",
            "Order Confirmed",
            "Under Process",
            "Supplied to Customer",
          ],
        },
        {
          key: "ITEM CATEGORY",
          value: [
            "RAW MATERIAL",
            "FINISHED GOOD",
            "SEAL",
            "BALL",
            "INTERNAL SPRING",
            "EXTERNAL SPRING",
          ],
        },
      ];

      dynamicOptions.forEach((dynamicItem) => {
        if (!dynamicItem.value.includes("Others")) {
          dynamicItem.value.push("Others");
        }
        const existing = selectOptionsArray.find(
          (opt) => opt.key.toLowerCase() === dynamicItem.key.toLowerCase(),
        );
        if (existing) {
          dynamicItem.value.forEach((val) => {
            if (!existing.value.includes(val)) {
              existing.value.push(val);
            }
          });
        } else {
          selectOptionsArray.push(dynamicItem);
        }
      });

      dispatch(setSelectOptionsArray(selectOptionsArray));
    }
  }, [data, dispatch]);

  return query;
};

export const useAddProcessData = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ items, id, rowDataId }) => {
      let hasFile = items.some((item) => item.value instanceof File);
      let response;
      if (hasFile) {
        const formData = new FormData();
        if (rowDataId) formData.append("rowDataId", rowDataId);

        const itemsForJson = items.map((item) => {
          if (item.value instanceof File) {
            formData.append(item.key, item.value);
            return { ...item, value: "" };
          }
          return item;
        });

        formData.append("items", JSON.stringify(itemsForJson));

        response = await axios.post(`${URL}/data/${id}`, formData, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "multipart/form-data",
          },
        });
      } else {
        const payload = { items, rowDataId };
        response = await axios.post(
          `${URL}/data/${id}`,
          payload,
          getAuthHeaders(),
        );
      }
      return response.data.process;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(["process", variables.id]);
      dispatch(
        setMessage({
          status: "success",
          description: "Data added successfully",
          message: "Added",
        }),
      );
    },
    onError: (error) => {
      console.log(error);
      dispatch(
        setMessage({
          status: "error",
          description: `${error.response.data.errorMessage}`,
          message: error.message,
        }),
      );
    },
  });
};

export const useUpdateProcessData = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ rowId, items, id }) => {
      const hasFile = items.some((item) => item.value instanceof File);
      let response;
      if (hasFile) {
        const formData = new FormData();
        formData.append("rowId", rowId);
        const itemsForJson = items.map((item) => {
          if (item.value instanceof File) {
            formData.append(item.key, item.value);
            return { ...item, value: "" };
          }
          return item;
        });
        formData.append("items", JSON.stringify(itemsForJson));
        response = await axios.put(`${URL}/data/${id}`, formData, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "multipart/form-data",
          },
        });
      } else {
        const payload = { items, rowId };
        response = await axios.put(
          `${URL}/data/${id}`,
          payload,
          getAuthHeaders(),
        );
      }
      return response.data.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(["process", variables.id]);
    },
    onError: (error) => {
      console.log(error);
      dispatch(
        setMessage({
          status: "error",
          description: `${error.response.data.errorMessage}`,
          message: error.message,
        }),
      );
    },
  });
};

export const useDeleteProcessData = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ rowId, id, userId }) => {
      const response = await axios.delete(`${URL}/data/${id}`, {
        data: { rowId, userId },
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(["process", variables.id]);
      dispatch(
        setMessage({
          status: "success",
          description: "Data deleted successfully",
          message: "Deleted",
        }),
      );
    },
    onError: (error) => {
      dispatch(
        setMessage({
          status: "error",
          description: `${error.response.data.errorMessage}`,
          message: error.message,
        }),
      );
    },
  });
};

// useDashboard removed — the monolithic /dashboard endpoint has been split
// into individual endpoints. Use the functions in services/dashboard.js instead.

// Default export acting as a hook for backward compatibility if needed,
// though we encourage using individual hooks.
function Process() {
  const addMutation = useAddProcessData();
  const updateMutation = useUpdateProcessData();
  const deleteMutation = useDeleteProcessData();

  const handleGetSingleProcess = async (id) => {
    try {
      const response = await axios.get(`${URL}/${id}`, getAuthHeaders());
      return response.data.data;
    } catch (error) {
      console.error("Error fetching single process:", error);
      throw error;
    }
  };

  return {
    handleAddData: addMutation.mutateAsync,
    handleUpdateData: updateMutation.mutateAsync,
    handleDeleteData: deleteMutation.mutateAsync,
    handleGetSingleProcess,
    loading:
      addMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending,
  };
}

export const useBulkConfig = (processId, enabled = true) => {
  return useQuery({
    queryKey: ["bulkConfig", processId],
    queryFn: async () => {
      const response = await axios.get(
        `${URL}/bulk/config/${encodeURIComponent(processId)}`,
        getAuthHeaders(),
      );
      return response.data.data;
    },
    enabled: !!processId && enabled,
    retry: false,
  });
};

export const useBulkFetch = () => {
  const dispatch = useDispatch();
  return useMutation({
    mutationFn: async (payload) => {
      const response = await axios.post(
        `${URL}/bulk/fetch`,
        payload,
        getAuthHeaders(),
      );
      return response.data;
    },
    onError: (error) => {
      dispatch(
        setMessage({
          status: "error",
          description:
            error?.response?.data?.errorMessage ||
            error?.message ||
            "Bulk fetch failed",
          message: "Error",
        }),
      );
    },
  });
};

export const useBulkUpsert = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const response = await axios.post(
        `${URL}/bulk/upsert`,
        payload,
        getAuthHeaders(),
      );
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["process"] });
      const failCount = data?.failed?.length || 0;
      const failDetails = (data?.failed || [])
        .slice(0, 3)
        .map((f) => f.message)
        .filter(Boolean)
        .join("; ");
      const summary = `Created ${data.created || 0}, updated ${data.updated || 0}, closed orders ${data.closedOrders || 0}${failCount ? `, failed ${failCount}` : ""}`;
      dispatch(
        setMessage({
          status: failCount
            ? data.created || data.updated
              ? "warning"
              : "error"
            : "success",
          description: failDetails ? `${summary}. ${failDetails}` : summary,
          message: "Bulk Upsert",
        }),
      );
    },
    onError: (error) => {
      dispatch(
        setMessage({
          status: "error",
          description:
            error?.response?.data?.errorMessage ||
            error?.message ||
            "Bulk upsert failed",
          message: "Error",
        }),
      );
    },
  });
};

export default Process;
