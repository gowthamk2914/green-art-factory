import { call, put, takeLatest } from "redux-saga/effects";
import axios from "axios";

import { API_URL } from "../../utils/constants"; // adjust path if yours differs
import {
  GET_SHOP_NOW_REQUEST,
  getShopNowSuccess,
  getShopNowFailure,
} from "./actions";

const fetchShopNow = () => axios.get(`${API_URL}/v1/shop-now`);

function* getShopNowSaga() {
  try {
    const response = yield call(fetchShopNow);
    yield put(getShopNowSuccess(response.data?.data ?? null));
  } catch (error) {
    yield put(
      getShopNowFailure(error?.response?.data?.message || error.message)
    );
  }
}

export default function* shopNowSaga() {
  yield takeLatest(GET_SHOP_NOW_REQUEST, getShopNowSaga);
}