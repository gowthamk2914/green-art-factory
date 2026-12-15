import {
  GET_SHOP_NOW_REQUEST,
  GET_SHOP_NOW_SUCCESS,
  GET_SHOP_NOW_FAILURE,
} from "./actions";

const initialState = {
  data: null,
  loading: false,
  error: null,
};

export default function shopNowReducer(state = initialState, action) {
  switch (action.type) {
    case GET_SHOP_NOW_REQUEST:
      return { ...state, loading: true, error: null };

    case GET_SHOP_NOW_SUCCESS:
      return { ...state, loading: false, data: action.payload, error: null };

    case GET_SHOP_NOW_FAILURE:
      return { ...state, loading: false, error: action.payload };

    default:
      return state;
  }
}