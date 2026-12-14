export const GET_VARIANT_PAGE_REQUEST = "GET_VARIANT_PAGE_REQUEST";
export const GET_VARIANT_PAGE_SUCCESS = "GET_VARIANT_PAGE_SUCCESS";
export const GET_VARIANT_PAGE_FAILURE = "GET_VARIANT_PAGE_FAILURE";

// slug = the product slug, e.g. "moss-creations"
export const getVariantPageRequest = (slug) => ({
  type: GET_VARIANT_PAGE_REQUEST,
  payload: slug,
});

export const getVariantPageSuccess = (data) => ({
  type: GET_VARIANT_PAGE_SUCCESS,
  payload: data,
});

export const getVariantPageFailure = (error) => ({
  type: GET_VARIANT_PAGE_FAILURE,
  payload: error,
});