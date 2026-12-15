export const GET_SHOP_NOW_REQUEST = "GET_SHOP_NOW_REQUEST";
export const GET_SHOP_NOW_SUCCESS = "GET_SHOP_NOW_SUCCESS";
export const GET_SHOP_NOW_FAILURE = "GET_SHOP_NOW_FAILURE";

export const getShopNowRequest = () => ({
  type: GET_SHOP_NOW_REQUEST,
});

export const getShopNowSuccess = (data) => ({
  type: GET_SHOP_NOW_SUCCESS,
  payload: data,
});

export const getShopNowFailure = (error) => ({
  type: GET_SHOP_NOW_FAILURE,
  payload: error,
});