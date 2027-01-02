import {resetCachedLists} from "./core/cache/cachedList";

// Danh sách giữ trong bộ nhớ không được lọt từ test này sang test khác.
afterEach(resetCachedLists);
