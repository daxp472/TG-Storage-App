import api from './axios';

// ===== Auth =====
export async function loginRequest(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

// ===== Files =====
export async function getFiles(params = {}) {
  const { data } = await api.get('/files', { params });
  return data;
}

export async function getFileById(id) {
  const { data } = await api.get(`/files/${id}`);
  return data;
}

export async function deleteFile(id) {
  const { data } = await api.delete(`/files/${id}`);
  return data;
}

export async function uploadFile(formData, onUploadProgress) {
  const { data } = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    onUploadProgress
  });
  return data;
}

export async function getFileStream(id) {
  return `/api/files/${id}/stream`;
}

// ===== Favourites =====
export async function toggleFavourite(fileId) {
  const { data } = await api.post(`/files/${fileId}/favourite`);
  return data;
}

// ===== Sharing =====
export async function generateShareLink(fileId) {
  const { data } = await api.post(`/files/${fileId}/share`);
  return data;
}

export async function getSharedFile(token) {
  const { data } = await api.get(`/shared/${token}`);
  return data;
}

// ===== Bulk Download =====
export async function bulkDownloadFiles(fileIds) {
  const response = await api.post('/files/bulk-download', { file_ids: fileIds }, {
    responseType: 'blob'
  });
  return response.data;
}

// ===== Albums =====
export async function createAlbum(albumData) {
  const { data } = await api.post('/albums', albumData);
  return data;
}

export async function getAlbums(params = {}) {
  const { data } = await api.get('/albums', { params });
  return data;
}

export async function updateAlbum(id, albumData) {
  const { data } = await api.patch(`/albums/${id}`, albumData);
  return data;
}

export async function deleteAlbum(id) {
  const { data } = await api.delete(`/albums/${id}`);
  return data;
}

export async function moveFileToAlbum(albumId, fileId, newAlbumId) {
  const { data } = await api.patch(`/albums/${albumId}/file`, {
    file_id: fileId,
    album_id: newAlbumId
  });
  return data;
}

// ===== Admin =====
export async function getAdminUsers(params = {}) {
  const { data } = await api.get('/admin/users', { params });
  return data;
}

export async function createAdminUser(userData) {
  const { data } = await api.post('/admin/users', userData);
  return data;
}

export async function updateAdminUser(id, userData) {
  const { data } = await api.patch(`/admin/users/${id}`, userData);
  return data;
}

export async function deleteAdminUser(id) {
  const { data } = await api.delete(`/admin/users/${id}`);
  return data;
}

export async function getAdminGroups(params = {}) {
  const { data } = await api.get('/admin/groups', { params });
  return data;
}

export async function createAdminGroup(groupData) {
  const { data } = await api.post('/admin/groups', groupData);
  return data;
}

export async function getAdminStats() {
  const { data } = await api.get('/admin/stats');
  return data;
}
