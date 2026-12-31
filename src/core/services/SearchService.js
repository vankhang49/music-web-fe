import axios from "axios";

const BASE_URL = process.env.REACT_APP_API_URL;

export const getSearchList = async (keyword) => {
    try {
        const response = await axios.get(`${BASE_URL}/api/public/search?keyword=${keyword}`);
        console.log(response.data);
        return response.data;
    } catch (e) {
        console.log(e)
        return [];
    }
}

export const searchCatalog = async (keyword) => {
    try {
        const response = await axios.get(`${BASE_URL}/api/public/search/catalog`, {params: {keyword}});
        return Array.isArray(response.data) ? response.data : [];
    } catch (e) {
        console.log(e)
        return [];
    }
}

/** Bài trong kho của một nghệ sĩ, chưa có trong máy (tối đa 25). */
export const searchCatalogByArtist = async (name) => {
    try {
        const response = await axios.get(`${BASE_URL}/api/public/search/catalog/artist`, {params: {name}});
        return Array.isArray(response.data) ? response.data : [];
    } catch (e) {
        console.log(e)
        return [];
    }
}
