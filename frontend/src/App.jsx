import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './hooks/useAuth';
import { AdminPage } from './pages/Admin';
import { FileDetailPage } from './pages/FileDetail';
import { GalleryPage } from './pages/Gallery';
import { LoginPage } from './pages/Login';
import { UploadPage } from './pages/Upload';
import { AlbumsPage } from './pages/Albums';
import { FavouritesPage } from './pages/Favourites';
import { SharedPage } from './pages/Shared';

function RootRedirect() {
  const { isLoggedIn } = useAuth();
  return <Navigate to={isLoggedIn ? '/gallery' : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/shared/:token" element={<SharedPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RootRedirect />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="upload" element={<UploadPage />} />
        <Route path="albums" element={<AlbumsPage />} />
        <Route path="favourites" element={<FavouritesPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="file/:id" element={<FileDetailPage />} />
      </Route>
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
