import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudyProvider } from './lib/store';
import { Layout } from './components/ui';
import Home from './pages/Home';
import Chapters from './pages/Chapters';
import ChapterPage from './pages/ChapterPage';
import Reviewer from './pages/Reviewer';
import Concepts from './pages/Concepts';
import Progress from './pages/Progress';

function App() {
  return (
    <StudyProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/chapters" element={<Chapters />} />
            <Route path="/chapters/:id" element={<ChapterPage />} />
            <Route path="/reviewer" element={<Reviewer />} />
            <Route path="/concepts" element={<Concepts />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </StudyProvider>
  );
}

export default App;
