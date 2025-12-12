import { useEffect, useContext } from "react";
import Button from "../../Button";
import { CardBody } from "../../CardBody/CardBody";
import PLUS_ICON from "../../../assets/icons/plus.svg";
import Modal from "../../Modal";
import { useState } from "react";
import Input from "../../Input";
import EDIT_ICON from "../../../assets/icons/edit.svg";
import DELETE_ICON from "../../../assets/icons/trash.svg";
import DataTable from "../../DataTable/DataTable";
import { Checkbox } from "antd";
import { useNavigate } from "react-router-dom";
import IMG1 from "../../../assets/articleMonitoringMocks/Rectangle 6.png";
import IMG2 from "../../../assets/articleMonitoringMocks/Rectangle 7.png";
import { useViewport } from "../../../hooks/use-viewport";
import axios from "axios";
import { showMessage } from "../../../utils/notify";
import { ShopContext } from "../../../providers/ShopContext";
import InstructionButton from "../../InstructionButton/InstructionButton";
import Lottie from "lottie-react";
import animationData from "../../../assets/anims/anim170ms.json";

const groupTableData = [];
const articlesTableData = [
  {
    id: 1,
    photo: IMG1,
    article: "ART-653",
    brend: "Odji",
    category: "Одежда",
    shop: "ИП Мухина",
  },
  {
    id: 2,
    photo: IMG2,
    article: "ART-322",
    brend: "JEM",
    category: "Дом",
    shop: "ИП Мухина",
  },
  {
    id: 3,
    photo: IMG1,
    article: "ART-653",
    brend: "Odji",
    category: "Одежда",
    shop: "ИП Мухина",
  },
  {
    id: 4,
    photo: IMG2,
    article: "ART-322",
    brend: "JEM",
    category: "Дом",
    shop: "ИП Мухина",
  },
  {
    id: 5,
    photo: IMG1,
    article: "ART-653",
    brend: "Odji",
    category: "Одежда",
    shop: "ИП Мухина",
  },
  {
    id: 6,
    photo: IMG1,
    article: "ART-653",
    brend: "Odji",
    category: "Одежда",
    shop: "ИП Мухина",
  },
  {
    id: 7,
    photo: IMG1,
    article: "ART-653",
    brend: "Odji",
    category: "Одежда",
    shop: "ИП Мухина",
  },
  {
    id: 8,
    photo: IMG1,
    article: "ART-653",
    brend: "Odji",
    category: "Одежда",
    shop: "ИП Мухина",
  },
];

export const GroupCreation = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isOpenArticles, setIsOpenArticles] = useState(false);
  const [groups, setGroups] = useState(groupTableData);
  const [groupName, setGroupName] = useState("");
  const [_, width] = useViewport();
  const { selectedShop } = useContext(ShopContext);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [groupIdToDelete, setGroupIdToDelete] = useState(null);
  const [loading, setLoading] = useState(true);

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

  // Fetch product groups for current user
  useEffect(() => {
    const fetchGroups = async () => {
      const userId = getUserIdFromStorage();
      if (!userId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const token =
        localStorage.getItem("authToken") ||
        localStorage.getItem("token") ||
        "";
      const baseUrl = `${
        import.meta.env.VITE_BASE_URL
      }/v1/users/${userId}/product-groups`;

      try {
        const params = { user_id: userId };
        if (selectedShop) params.shop_id = selectedShop;

        const resp = await axios.get(baseUrl, {
          headers: { Authorization: token, "Content-Type": "application/json" },
          params,
        });

        // Expecting array in resp.data; if empty array keep current UI (groups stays empty)
        if (Array.isArray(resp.data)) {
          setGroups(resp.data);
        } else {
        }
      } catch (e) {
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, [selectedShop]);

  const groupTableColumns = [
    {
      key: "name",
      titleCentered: false,
      cellClassName: width < 1800 ? "w-[166px]" : "w-[640px]",
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">
          Название группы
        </span>
      ),
      render: (value) => (
        <div className="px-1">
          <span className="text-[12px] text-[#6C7A99] font-bold underline">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "products",
      titleCentered: false,
      cellClassName: width < 1800 ? "w-[120px]" : "w-[440px]",
      headerClassName: "",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">
          Артикулы, шт
        </span>
      ),
      render: (value, row) => (
        <div className="flex justify-start px-1">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {row.products ? row.products.length : 0} шт
          </span>
        </div>
      ),
    },
    {
      key: "actions",
      titleCentered: false,
      titleEnd: true,
      cellClassName: width < 1800 ? "w-[100px]" : "w-[440px]",
      title: (
        <div className="text-[#6C7A99] text-[12px] font-bold">Действия</div>
      ),
      render: (value, row) => (
        <div className="flex !justify-end gap-2 px-4">
          <img
            className="cursor-pointer"
            src={EDIT_ICON}
            alt="edit"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/settings/group-details/${row.id}`);
            }}
          />
          <img
            className="cursor-pointer"
            src={DELETE_ICON}
            alt="delete"
            onClick={(e) => {
              e.stopPropagation();
              openDeleteModal(row.id);
            }}
          />
        </div>
      ),
    },
  ];

  const articlesTableColumns = [
    {
      key: "checkbox",
      cellClassName: "w-[20px] !pl-[5px] !pr-0",
      headerClassName: "!p-0 !w-[20px]",
      render: () => (
        <div className=" h-[41.8px] flex items-center justify-center">
          <Checkbox />
        </div>
      ),
    },
    {
      key: "photo",
      titleCentered: false,
      cellClassName: "w-[32px] !pl-[7px]",
      headerClassName: "!p-0",
      title: <span className="text-[#6C7A99] text-[12px] font-bold">Фото</span>,
      render: (value) => (
        <div className="">
          <img src={value} alt="dada" />
        </div>
      ),
    },
    {
      key: "article",
      cellClassName: "w-[62px]",
      titleCentered: true,
      headerClassName: "!p-0 !pl-[8px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Артикулы</span>
      ),
      render: (value) => (
        <div className="flex justify-center">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "brend",
      cellClassName: "w-[39px]",
      titleCentered: true,
      headerClassName: "!p-0 !pl-[8px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Бренд</span>
      ),
      render: (value) => (
        <div className="flex justify-center">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "category",
      cellClassName: "w-[64px]",
      titleCentered: true,
      headerClassName: "!p-0",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Категория</span>
      ),
      render: (value) => (
        <div className="flex justify-center">
          <span className="text-[12px] text-[#6C7A99] font-medium">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "shop",
      cellClassName: "w-[48px] !pr-0",
      titleCentered: false,
      headerClassName: "!p-0 !pl-[15px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Магазин</span>
      ),
      render: (value) => (
        <div className="flex">
          <span className="text-[12px] text-[#6C7A99] font-medium whitespace-nowrap">
            {value}
          </span>
        </div>
      ),
    },
    {
      key: "action",
      cellClassName: "w-[60px] !pl-[18px]",
      titleCentered: false,
      headerClassName: "!p-0 !pr-[10px]",
      title: (
        <span className="text-[#6C7A99] text-[12px] font-bold">Действия</span>
      ),
      render: () => (
        <img className="cursor-pointer" src={DELETE_ICON} alt="delete" />
      ),
    },
  ];

  const handleAddGroup = async () => {
    if (groupName.trim() === "") return;

    const userId = getUserIdFromStorage();
    if (!userId) {
      return;
    }

    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/product-groups`;

    try {
      const requestData = { name: groupName };
      if (selectedShop) requestData.shop_id = selectedShop;

      const resp = await axios.post(baseUrl, requestData, {
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        params: { user_id: userId },
      });

      // Update local state with the response from server
      setGroups((prev) => [
        ...prev,
        { id: resp.data.id || prev.length + 1, name: groupName, article: 0 },
      ]);
      setGroupName("");
      setIsOpen(false);

      // Show success message
      try {
        showMessage("success", "Группа создана");
      } catch (e) {}
    } catch (error) {
      // Show error message
      try {
        showMessage("error", "Ошибка при создании группы");
      } catch (e) {}
    }
  };

  const handleDeleteGroup = async (groupId) => {
    const userId = getUserIdFromStorage();
    if (!userId) {
      return;
    }

    const token =
      localStorage.getItem("authToken") || localStorage.getItem("token") || "";

    const baseUrl = `${
      import.meta.env.VITE_BASE_URL
    }/v1/users/${userId}/product-groups/${groupId}`;

    try {
      const params = {};
      if (selectedShop) params.shop_id = selectedShop;

      await axios.delete(baseUrl, {
        headers: {
          Authorization: token,
          "Content-Type": "application/json",
        },
        params,
      });

      // Update local state by removing the deleted group
      setGroups((prev) => prev.filter((group) => group.id !== groupId));

      // Show success message
      try {
        showMessage("success", "Группа удалена");
      } catch (e) {}
    } catch (error) {
      // Show error message
      try {
        showMessage("error", "Ошибка при удалении группы");
      } catch (e) {}
    }
  };

  const openDeleteModal = (groupId) => {
    setGroupIdToDelete(groupId);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setGroupIdToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!groupIdToDelete) return;

    await handleDeleteGroup(groupIdToDelete);
    closeDeleteModal();
  };
  return (
    <CardBody
      className={`flex flex-col ${
        (groups.length === 0 || loading) &&
        "h-[515px] justify-center items-center pt-0"
      }`}
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2">
          <Lottie
            animationData={animationData}
            loop={true}
            style={{ width: 50, height: 50 }}
          />
          <div className="text-[#6C7A99]">Загрузка данных...</div>
        </div>
      ) : groups.length === 0 ? (
        <div className="flex flex-col gap-5 max-w-[275px] sm:max-w-[346px]">
          <div className="flex flex-col gap-2.5 text-center">
            <h2 className="text-[14px] text-[#1F2A44] font-bold leading-[20.3px]">
              Здесь пока нет ни одной группы
            </h2>
            <span className="text-[14px] text-[#6C7A99] leading-[15px] font-normal">
              Создайте первую, чтобы начать работу с группами
            </span>
          </div>
          <div className="w-full flex flex-col items-center gap-2">
            <button
              onClick={() => setIsOpen(true)}
              className="w-full cursor-pointer flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px]"
            >
              Создать
              <img src={PLUS_ICON} alt="plus" />
            </button>
            <InstructionButton
              className="w-full block max-[1300px]:!hidden"
              style={{ height: "36px" }}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-[14px] text-[#1F2A44] font-bold">
                Группы
              </span>
            </div>
            <div className="flex items-center gap-2">
              <InstructionButton
                className="max-[410px]:w-full block max-[1300px]:!hidden"
                style={{ height: "36px" }}
              />
              <button
                onClick={() => setIsOpen(true)}
                className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px] w-[194px]"
              >
                Добавить группу
                <img src={PLUS_ICON} alt="plus" />
              </button>
            </div>
          </div>
          <div>
            <DataTable
              data={groups}
              columns={groupTableColumns}
              height="auto"
              onRowClick={(group) => {
                if (group?.id) {
                  navigate(`/settings/group-details/${group.id}`);
                }
              }}
            />
          </div>
        </div>
      )}

      <Modal
        title={"Новая группа"}
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setGroupName("");
        }}
        className={"max-w-[457px] max-md:w-[350px]"}
      >
        <div className="flex flex-col gap-6 pt-5">
          <Input
            className={"h-[36px]"}
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder="Название группы..."
          />
          <div className="flex items-center gap-[12px] max-md:justify-center">
            <button
              onClick={handleAddGroup}
              className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px] w-[124px] max-md:w-full"
            >
              Создать
              <img src={PLUS_ICON} alt="plus" />
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] rounded-[8px] bg-[#FFFFFF] text-[#1F2A44] border border-[#E2E8F8] h-[36px] w-[124px] max-md:w-full hover:bg-[#3F6BE8] hover:border-[#3F6BE8] hover:text-white"
            >
              Отмена
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        title={"Группа: 1"}
        isOpen={isOpenArticles}
        onClose={() => setIsOpenArticles(false)}
        className={"max-w-[544px] max-sm:w-[350px]"}
      >
        <div className="flex gap-[12px] pt-[13px] max-sm:flex-wrap">
          <button className="cursor-pointer flex justify-center items-center gap-[9px] text-[14px] text-[#ffff] rounded-[8px] bg-[#3F6BE8] h-[36px] w-[194px] max-sm:w-full">
            Добавить артикулы
            <img src={PLUS_ICON} alt="plus" />
          </button>
          <Button
            isHover={true}
            width={width <= 640 ? "100%" : "194px"}
            height={"36px"}
            name={"Удалить артикулы"}
          />
        </div>
        <DataTable
          columns={articlesTableColumns}
          data={articlesTableData}
          enableVerticalScroll={true}
          height="290px"
          className="mt-[21px]"
        />
        <div className="flex justify-between items-center mt-[44px] max-md:mt-[20px] max-md:flex-col-reverse max-md:justify-start max-md:items-start">
          <div className="flex items-center gap-[12px] max-sm:pt-5 max-md:justify-center max-md:w-full">
            <Button
              width={width < 768 ? "100%" : "124px"}
              height={"36px"}
              name={"Сохранить"}
            />
            <Button
              isHover={true}
              width={width < 768 ? "100%" : "124px"}
              height={"36px"}
              name={"Отмена"}
            />
          </div>
          <span className="text-[14px] text-[#1F2A44]">Выбрано: 3</span>
        </div>
      </Modal>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title="Вы действительно хотите удалить группу?"
        className="xl:w-[457px] md:w-[457px] w-[350px]"
      >
        <div className="flex flex-col gap-[20px] mt-[20px]">
          <p className="text-[14px] text-[#1F2A44]">
            После удаления группа исчезнет из списка. Это действие нельзя
            отменить
          </p>
          <div className="flex gap-[12px]">
            <Button
              name="Да"
              height={36}
              isHover={true}
              isActive={true}
              onClick={handleConfirmDelete}
              className="text-[12px] w-full"
            />
            <Button
              name="Нет"
              height={36}
              isHover={true}
              isActive={false}
              onClick={closeDeleteModal}
              className="text-[12px] w-full"
            />
          </div>
        </div>
      </Modal>
    </CardBody>
  );
};
