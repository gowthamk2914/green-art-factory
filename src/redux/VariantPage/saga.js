import { call, put, takeLatest } from "redux-saga/effects";
import axios from "axios";

import { API_URL } from "../../utils/constants"; // adjust path if yours differs
import {
  GET_VARIANT_PAGE_REQUEST,
  getVariantPageSuccess,
  getVariantPageFailure,
} from "./actions";

const fetchProduct = (slug) => axios.get(`${API_URL}/v1/products/${slug}`);

function* getVariantPageSaga(action) {
  try {
    const response = yield call(fetchProduct, action.payload);
    yield put(getVariantPageSuccess(response.data?.data ?? null));
  } catch (error) {
    yield put(
      getVariantPageFailure(error?.response?.data?.message || error.message)
    );
  }
}

export default function* variantPageSaga() {
  yield takeLatest(GET_VARIANT_PAGE_REQUEST, getVariantPageSaga);
}