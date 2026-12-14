import {
  GET_VARIANT_PAGE_REQUEST,
  GET_VARIANT_PAGE_SUCCESS,
  GET_VARIANT_PAGE_FAILURE,
} from "./actions";

const initialState = {
  data: null,
  loading: false,
  error: null,
};

export default function variantPageReducer(state = initialState, action) {
  switch (action.type) {
    case GET_VARIANT_PAGE_REQUEST:
      return { ...state, loading: true, error: null };

    case GET_VARIANT_PAGE_SUCCESS:
      return { ...state, loading: false, data: action.payload, error: null };

    case GET_VARIANT_PAGE_FAILURE:
      return { ...state, loading: false, error: action.payload };

    default:
      return state;
  }
}