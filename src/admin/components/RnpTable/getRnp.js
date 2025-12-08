import axios from "axios";

export const getRnp = async (user_id, nm_id, shop_id) => {
  try {
    const token = localStorage.getItem("authToken");

    const baseUrl = `${import.meta.env.VITE_BASE_URL}/v1/rnp`;
    const params = new URLSearchParams({ user_id });
    if (nm_id) params.append("nm_id", nm_id);
    if (shop_id) params.append("shop_id", shop_id);

    const response = await axios.get(`${baseUrl}?${params.toString()}`, {
      headers: {
        Authorization: token || "",
      },
    });

    if (response.status === 200 && Array.isArray(response.data)) {
      return response.data;
    } else {
      return generateMockData();
    }
  } catch (error) {
    return generateMockData();
  }
};

const generateMockData = () => [
  {
    dt: "2025-10-06",
    nm_id: 12345,
    vendor_code: "ABC-123",
    transitions: 120,
    added_to_cart: 50,
    orders: 30,
    orders_sum: 45000,
    buyouts: 25,
    buyouts_sum: 37500,
    buyout_pct_vb: 20,
    add_to_cart_conv: 41.7,
    cart_to_order_conv: 60,
    price: 1500,
    stock_count: 100,
    stock_sum: 150000,
    to_client_count: 5,
    from_client_count: 3,
    price_with_spp: 1480,
    spp_pct: 2,
    total_stock: 120,
    turnover_days: 15,
    depletion_date: "2025-10-21",
    id: 1,
  },
  {
    dt: "2025-10-07",
    nm_id: 12346,
    vendor_code: "ABC-124",
    transitions: 100,
    added_to_cart: 40,
    orders: 25,
    orders_sum: 37500,
    buyouts: 20,
    buyouts_sum: 30000,
    buyout_pct_vb: 20,
    add_to_cart_conv: 40,
    cart_to_order_conv: 50,
    price: 1500,
    stock_count: 80,
    stock_sum: 120000,
    to_client_count: 4,
    from_client_count: 2,
    price_with_spp: 1480,
    spp_pct: 2,
    total_stock: 100,
    turnover_days: 12,
    depletion_date: "2025-10-22",
    id: 2,
  },
  {
    dt: "2025-10-08",
    nm_id: 12347,
    vendor_code: "ABC-125",
    transitions: 140,
    added_to_cart: 60,
    orders: 35,
    orders_sum: 52500,
    buyouts: 30,
    buyouts_sum: 45000,
    buyout_pct_vb: 21.4,
    add_to_cart_conv: 42.8,
    cart_to_order_conv: 50,
    price: 1500,
    stock_count: 90,
    stock_sum: 135000,
    to_client_count: 6,
    from_client_count: 3,
    price_with_spp: 1490,
    spp_pct: 2,
    total_stock: 110,
    turnover_days: 14,
    depletion_date: "2025-10-23",
    id: 3,
  },
  {
    dt: "2025-10-09",
    nm_id: 12348,
    vendor_code: "ABC-126",
    transitions: 110,
    added_to_cart: 55,
    orders: 28,
    orders_sum: 42000,
    buyouts: 22,
    buyouts_sum: 33000,
    buyout_pct_vb: 20,
    add_to_cart_conv: 50,
    cart_to_order_conv: 40,
    price: 1500,
    stock_count: 95,
    stock_sum: 142500,
    to_client_count: 5,
    from_client_count: 4,
    price_with_spp: 1485,
    spp_pct: 2,
    total_stock: 115,
    turnover_days: 16,
    depletion_date: "2025-10-24",
    id: 4,
  },
  {
    dt: "2025-10-10",
    nm_id: 12349,
    vendor_code: "ABC-127",
    transitions: 130,
    added_to_cart: 45,
    orders: 32,
    orders_sum: 48000,
    buyouts: 27,
    buyouts_sum: 40500,
    buyout_pct_vb: 21,
    add_to_cart_conv: 34.6,
    cart_to_order_conv: 60,
    price: 1500,
    stock_count: 85,
    stock_sum: 127500,
    to_client_count: 6,
    from_client_count: 3,
    price_with_spp: 1495,
    spp_pct: 2,
    total_stock: 105,
    turnover_days: 13,
    depletion_date: "2025-10-25",
    id: 5,
  },
];

export default generateMockData;
