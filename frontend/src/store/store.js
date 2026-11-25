// src/store/store.js
// Redux Store configuration for Latitude Techno Labs Enterprise Workplace

import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from '../services/api/apiSlice';

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
});

if (typeof window !== 'undefined') {
  window.__REDUX_STORE__ = store;
}

export default store;

