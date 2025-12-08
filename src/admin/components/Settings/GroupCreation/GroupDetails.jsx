import { useState, useEffect, useContext } from "react";
import { CardBody } from "../../CardBody/CardBody";
import PLUS_ICON from "../../../assets/icons/plus.svg";
import Modal from "../../Modal";
import Selected from "../../Selected";
import IMG1 from "../../../assets/articleMonitoringMocks/Rectangle 6.png";
import IMG2 from "../../../assets/articleMonitoringMocks/Rectangle 7.png";
import { Checkbox } from "antd";
import DataTable from "../../DataTable/DataTable";
import Button from "../../Button";
import { useViewport } from "../../../hooks/use-viewport";
import { useParams } from "react-router-dom";
import axios from "axios";
import { ShopContext } from "../../../providers/ShopContext";
import { SearchInput } from "../../SearchInput";
import { showMessage } from "../../../utils/notify";

const GroupDetails = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [_, width] = useViewport();
  const [groupData, setGroupData] = useState(null);
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const { selectedShop } = useContext(ShopContext);
  const { id: groupId } = useParams();

  // Helper to extract user id from localStorage.userInfo
  const getUserIdFromStorage = () => {
    try {
      const userInfo = localStorage.getItem("userInfo");
      if (!userInfo) return null;
      const parsed = JSON.parse(userInfo);
      return parsed?.id ?? null;
    } catch (e) {
      return null;
    }
  };

  // Fetch group details and products
  useEffect(() => {
    const fetchGroupDetails = async () => {
      const userId = getUserIdFromStorage();

      if (!userId || !groupId) {
        return;
      }

      setLoading(true);
      const token =
        localStorage.getItem("authToken") ||
        localStorage.getItem("token") ||
        "";

      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/product-groups/${groupId}`;

      try {
        const params = { user_id: userId, group_id: groupId };
        if (selectedShop) params.shop_id = selectedShop;

        const resp = await axios.get(baseUrl, {
          headers: { Authorization: token, "Content-Type": "application/json" },
          params,
        });

        setGroupData(resp.data);
        setProducts(resp.data.products || []);
      } catch (e) {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchGroupDetails();
  }, [groupId, selectedShop]);

  // Debounced search effect
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredProducts(allProducts);
      return;
    }

    const timeoutId = setTimeout(() => {
      searchProducts(searchQuery);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Fetch brands
  const fetchBrands = async () => {
    const userId = getUserIdFromStorage();
    if (!userId) return;

    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/products/brands`;

    try {
      const params = { user_id: userId };
      if (selectedShop) params.shop_id = selectedShop;

      const resp = await axios.get(baseUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
        params,
      });

      setBrands(resp.data.brands || []);
    } catch (e) {
      setBrands([]);
    }
  };

  // Fetch subjects (categories)
  const fetchSubjects = async () => {
    const userId = getUserIdFromStorage();
    if (!userId) return;

    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/products/subjects`;

    try {
      const params = { user_id: userId };
      if (selectedShop) params.shop_id = selectedShop;

      const resp = await axios.get(baseUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
        params,
      });

      setSubjects(resp.data.subjects || []);
    } catch (e) {
      setSubjects([]);
    }
  };

  // Fetch product groups via search API with optional filters (overrides to avoid stale state)
  const fetchProductGroups = async ({ brand, subject, query } = {}) => {
    const userId = getUserIdFromStorage();
    if (!userId) return [];

    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/product-groups/search`;

    try {
      const params = { user_id: userId };
      if (selectedShop) params.shop_id = selectedShop;
      const effectiveBrand = brand ?? selectedBrand;
      const effectiveSubject = subject ?? selectedSubject;
      const effectiveQuery = (query ?? searchQuery) || "";
      if (effectiveBrand && effectiveBrand !== "all")
        params.brand = effectiveBrand;
      if (effectiveSubject && effectiveSubject !== "all")
        params.subject = effectiveSubject;
      if (effectiveQuery && effectiveQuery.trim())
        params.query = effectiveQuery.trim();

      const resp = await axios.get(baseUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
        params,
      });

      // API returns { products: [...], count }
      return resp?.data?.products || [];
    } catch (e) {
      return [];
    }
  };

  // Fetch all products for modal
  const fetchAllProducts = async () => {
    const userId = getUserIdFromStorage();
    if (!userId) return;

    setModalLoading(true);
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/products`;

    try {
      const params = { user_id: userId };
      if (selectedShop) params.shop_id = selectedShop;

      const resp = await axios.get(baseUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
        params,
      });

      setAllProducts(resp.data || []);
      setFilteredProducts(resp.data || []);

      // Update selected products based on server data for all products
      const productsInGroup = await getProductsInCurrentGroup();
      setSelectedProducts(productsInGroup);
    } catch (e) {
      setAllProducts([]);
      setFilteredProducts([]);
    } finally {
      setModalLoading(false);
    }
  };

  // Fetch products by brand
  const fetchProductsByBrand = async (brand) => {
    const userId = getUserIdFromStorage();
    if (!userId || !brand) return;

    setModalLoading(true);
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/products/by-brand`;

    try {
      const params = { user_id: userId, brand };
      if (selectedShop) params.shop_id = selectedShop;

      const resp = await axios.get(baseUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
        params,
      });

      const filteredProducts = resp.data.products || [];
      setFilteredProducts(filteredProducts);

      // Update selected products based on server data for filtered products
      const productsInGroup = await getFilteredProductsInCurrentGroup(
        filteredProducts
      );
      setSelectedProducts(productsInGroup);
    } catch (e) {
      setFilteredProducts([]);
    } finally {
      setModalLoading(false);
    }
  };

  // Fetch products by subject
  const fetchProductsBySubject = async (subject) => {
    const userId = getUserIdFromStorage();
    if (!userId || !subject) return;

    setModalLoading(true);
    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/products/by-subject`;

    try {
      const params = { user_id: userId, subject };
      if (selectedShop) params.shop_id = selectedShop;

      const resp = await axios.get(baseUrl, {
        headers: { Authorization: token, "Content-Type": "application/json" },
        params,
      });

      const filteredProducts = resp.data.products || [];
      setFilteredProducts(filteredProducts);

      // Update selected products based on server data for filtered products
      const productsInGroup = await getFilteredProductsInCurrentGroup(
        filteredProducts
      );
      setSelectedProducts(productsInGroup);
    } catch (e) {
      setFilteredProducts([]);
    } finally {
      setModalLoading(false);
    }
  };

  // Search products within product-groups/search
  const searchProducts = async (query) => {
    if (!query.trim()) return;
    setModalLoading(true);
    try {
      const list = await fetchProductGroups({
        query,
        brand: selectedBrand,
        subject: selectedSubject,
      });
      setFilteredProducts(list);
      // Не трогаем selectedProducts — сохраняем выбор пользователя до сохранения
    } catch (e) {
      setFilteredProducts([]);
    } finally {
      setModalLoading(false);
    }
  };

  // Определить выбранные товары: сравнение id (в группе) и product_id (в модалке)
  const getProductsInCurrentGroup = async (compareList) => {
    const groupIdsSet = new Set((products || []).map((p) => p.id));
    const listForCompare = compareList || allProducts || [];
    return listForCompare
      .filter((p) => groupIdsSet.has(p.product_id || p.id))
      .map((p) => p.product_id || p.id);
  };

  // Для отфильтрованного списка — то же сравнение
  const getFilteredProductsInCurrentGroup = async (filteredProducts) => {
    const groupIdsSet = new Set((products || []).map((p) => p.id));
    return (filteredProducts || [])
      .filter((p) => groupIdsSet.has(p.product_id || p.id))
      .map((p) => p.product_id || p.id);
  };

  // Load products when modal opens
  const handleModalOpen = async () => {
    setIsOpen(true);

    // Reset filters and search
    setSelectedBrand("all");
    setSelectedSubject("all");
    setSearchQuery("");
    setResetKey(0); // Reset key for fresh start

    // Load brands/subjects
    fetchBrands();
    fetchSubjects();

    // Load products for modal via product-groups/search
    setModalLoading(true);
    try {
      const list = await fetchProductGroups();
      setAllProducts(list);
      setFilteredProducts(list);
      const productsInGroup = await getProductsInCurrentGroup(list);
      setSelectedProducts(productsInGroup);
    } finally {
      setModalLoading(false);
    }
  };

  // Add selected products to group
  const handleAddProducts = async () => {
    const userId = getUserIdFromStorage();
    if (!userId || !groupId) return;

    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/product-groups/ids`;

    try {
      // Get current product IDs in the group from server data
      const currentProductIds = await getProductsInCurrentGroup();

      // Find products to add (selected but not in group)
      const productsToAdd = selectedProducts.filter(
        (id) => !currentProductIds.includes(id)
      );

      // Find products to remove (in group but not selected)
      const productsToRemove = currentProductIds.filter(
        (id) => !selectedProducts.includes(id)
      );

      // If there are changes, update the group
      if (productsToAdd.length > 0 || productsToRemove.length > 0) {
        const requestData = {
          group_id: parseInt(groupId),
          product_ids: selectedProducts, // Send all selected products
        };
        if (selectedShop) requestData.shop_id = parseInt(selectedShop);

        await axios.post(baseUrl, requestData, {
          headers: {
            Authorization: token,
            "Content-Type": "application/json",
          },
        });
      }

      // Close modal and refresh group data
      setIsOpen(false);

      // Reset modal state
      setSelectedBrand("all");
      setSelectedSubject("all");
      setSearchQuery("");
      setFilteredProducts([]);
      setAllProducts([]);
      setSelectedProducts([]);
      setResetKey((prev) => prev + 1);

      // Refresh group details to show updated products
      const fetchGroupDetails = async () => {
        setLoading(true);
        const baseUrl = `${
          import.meta.env.VITE_BASE_URL
        }/v1/users/${userId}/product-groups/${groupId}`;

        try {
          const params = { user_id: userId, group_id: groupId };
          if (selectedShop) params.shop_id = selectedShop;

          const resp = await axios.get(baseUrl, {
            headers: {
              Authorization: token,
              "Content-Type": "application/json",
            },
            params,
          });

          setGroupData(resp.data);
          setProducts(resp.data.products || []);
        } catch (e) {
          setProducts([]);
        } finally {
          setLoading(false);
        }
      };

      fetchGroupDetails();
    } catch (error) {}
  };

  // Handle checkbox change
  const handleProductSelect = (productId, isChecked) => {
    if (isChecked) {
      setSelectedProducts((prev) => [...prev, productId]);
    } else {
      setSelectedProducts((prev) => prev.filter((id) => id !== productId));
    }
  };

  // Handle modal close
  const handleModalClose = () => {
    setIsOpen(false);
    // Полный сброс состояния модалки
    setSelectedBrand("all");
    setSelectedSubject("all");
    setSearchQuery("");
    setFilteredProducts([]);
    setAllProducts([]);
    setSelectedProducts([]);
    setResetKey((prev) => prev + 1);
  };

  // Handle brand selection
  const handleBrandChange = async (brand) => {
    setSelectedBrand(brand);
    const list = await fetchProductGroups({
      brand,
      subject: selectedSubject,
      query: searchQuery,
    });
    setAllProducts(list);
    setFilteredProducts(list);
    // Не пересчитываем selectedProducts при смене фильтра
  };

  // Handle subject selection
  const handleSubjectChange = async (subject) => {
    setSelectedSubject(subject);
    const list = await fetchProductGroups({
      subject,
      brand: selectedBrand,
      query: searchQuery,
    });
    setAllProducts(list);
    setFilteredProducts(list);
    // Не пересчитываем selectedProducts при смене фильтра
  };

  // Handle search input change with debounce
  const handleSearchChange = async (query) => {
    setSearchQuery(query);

    // Clear search if query is empty: перезагружаем список по текущим brand+subject
    if (!query.trim()) {
      const list = await fetchProductGroups({
        brand: selectedBrand,
        subject: selectedSubject,
        query: "",
      });
      setAllProducts(list);
      setFilteredProducts(list);
      return;
    }

    // Debounce search
    const timeoutId = setTimeout(() => {
      searchProducts(query);
    }, 500);

    return () => clearTimeout(timeoutId);
  };

  // Columns for main table (without checkboxes)
  const mainTableColumns = [
    {
      key: "photo",
      titleCentered: false,
      cellClassName: "w-[32px]",
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold ">Фото</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !px-[0px]">
          <img
            src={value}
            alt="product"
            className="w-6 h-6 object-cover rounded"
          />
        </div>
      ),
    },
    {
      key: "vendor_code",
      cellClassName: "w-[162px]",
      titleCentered: false,
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Артикулы</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !p-0">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "brand",
      cellClassName: "w-[139px]",
      titleCentered: false,
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Бренд</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !p-0">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "subject",
      cellClassName: "w-[64px]",
      titleCentered: false,
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Категория</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !p-0">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
  ];

  // Columns for modal table (with checkboxes)
  const modalTableColumns = [
    {
      key: "checkbox",
      titleCentered: false,
      cellClassName: "w-[20px] !px-2.5",
      headerClassName: "!px-4",
      render: (_, row) => (
        <div className=" h-[41.8px] flex items-center justify-center">
          <Checkbox
            checked={selectedProducts.includes(row.id || row.product_id)}
            onChange={(e) =>
              handleProductSelect(row.id || row.product_id, e.target.checked)
            }
          />
        </div>
      ),
    },
    {
      key: "photo",
      titleCentered: false,
      cellClassName: "w-[32px] !pl-0",
      headerClassName: "!p-0",
      title: <span className="text-[#6C7A99] text-[12px] font-bold">Фото</span>,
      render: (value) => (
        <div className="!flex !items-center !justify-center">
          <img
            src={value}
            alt="product"
            className="w-6 h-6 object-cover rounded"
          />
        </div>
      ),
    },
    {
      key: "vendor_code",
      cellClassName: "w-[122px]",
      titleCentered: false,
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Артикулы</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !p-0">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "brand",
      cellClassName: "w-[100px]",
      titleCentered: false,
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Бренд</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !p-0">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "subject",
      cellClassName: "w-[64px]",
      titleCentered: false,
      headerClassName: "!px-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Категория</span>
      ),
      render: (value) => (
        <div className="!flex !items-start !justify-start !p-0">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="w-full mx-auto max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px]">
        <p className="text-[14px] text-[#1F2A44] font-bold my-[14px_14px] leading-[20.3px]"></p>
        <CardBody className="h-[515px] flex flex-col justify-center items-center pt-0">
          <div className="text-[14px] text-[#6C7A99]">Загрузка...</div>
        </CardBody>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto max-w-[1369px] max-2xl:px-[48px] max-sm:px-[20px]">
      <p className="text-[14px] text-[#1F2A44] font-bold my-[14px_14px] leading-[20.3px]"></p>

      {products.length === 0 ? (
        <CardBody
          className={`h-[515px] flex flex-col justify-center items-center pt-0`}
        >
          <div className="flex flex-col gap-5 max-w-[275px] sm:max-w-[346px]">
            <div className="flex flex-col gap-2.5 text-center">
              <h2 className="text-[14px] text-[#1F2A44] font-bold leading-[20.3px]">
                В группе нет артикулов
              </h2>
              <span className="text-[14px] text-[#6C7A99] leading-[18px] font-normal">
                Добавьте артикулы, чтобы иметь возможность формировать свои
                отчеты в разрезе групп
              </span>
            </div>
            <button
              onClick={handleModalOpen}
              className="flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px]"
            >
              Добавить
              <img src={PLUS_ICON} alt="plus" />
            </button>
          </div>
        </CardBody>
      ) : (
        <CardBody>
          <div className="flex flex-col gap-4">
            <div className="flex max-[430px]:flex-col max-[430px]:items-start justify-between items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[14px] text-[#1F2A44] font-bold">
                  Артикулы
                </span>
              </div>
              <button
                onClick={handleModalOpen}
                className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px] max-[430px]:w-full w-[234px]"
              >
                Редактировать артикулы
                <img src={PLUS_ICON} alt="plus" />
              </button>
            </div>
            <div>
              <DataTable
                data={products}
                columns={mainTableColumns}
                height="auto"
              />
            </div>
          </div>
        </CardBody>
      )}

      <Modal
        title={"Управление артикулами"}
        isOpen={isOpen}
        onClose={handleModalClose}
        className={"max-w-[457px] max-sm:w-[350px]"}
      >
        <div className="flex gap-[12px] pt-5 max-[768px]:flex-col">
          <div className="flex gap-[12px]">
            <Selected
              key={`brand-${resetKey}`}
              width={width < 768 ? "100%" : "106px"}
              placeholder="Бренды"
              options={brands}
              value={selectedBrand}
              onChange={handleBrandChange}
              isMainSelectNotSecondary={true}
              isGroupCreateSelect={true}
            />
            <Selected
              key={`subject-${resetKey}`}
              width={width < 768 ? "100%" : "122px"}
              placeholder="Категории"
              options={subjects}
              value={selectedSubject}
              onChange={handleSubjectChange}
              isMainSelectNotSecondary={true}
              isGroupCreateSelect={true}
            />
          </div>
          <div>
            <SearchInput
              placeholder="Поиск..."
              styles="w-full h-[30px]"
              value={searchQuery}
              onChange={handleSearchChange}
              isMainInputNotSecondary={true}
            />
          </div>
        </div>
        {modalLoading ? (
          <div className="flex justify-center items-center h-[292px] mt-[21px]">
            <div className="text-[14px] text-[#6C7A99]">Загрузка...</div>
          </div>
        ) : (
          <DataTable
            columns={modalTableColumns}
            data={filteredProducts}
            enableVerticalScroll={true}
            height="290px"
            className="mt-[21px]"
          />
        )}
        <div className="flex justify-between items-center mt-[44px] max-md:mt-[20px] max-md:flex-col-reverse max-md:justify-start max-md:items-start">
          <div className="flex items-center gap-[12px] max-sm:pt-5 max-md:justify-center max-md:w-full">
            <Button
              width={width < 768 ? "100%" : "124px"}
              height={"36px"}
              name={"Применить"}
              onClick={handleAddProducts}
            />
            <Button
              isHover={true}
              width={width < 768 ? "100%" : "124px"}
              height={"36px"}
              name={"Отмена"}
              onClick={handleModalClose}
            />
          </div>
          <span className="text-[14px] text-[#1F2A44]">
            Выбрано: {selectedProducts.length}
          </span>
        </div>
      </Modal>
    </div>
  );
};

export default GroupDetails;
