/**
 * 应用主组件
 * 配置路由和全局状态提供者
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Web3Provider } from './contexts/Web3Context';
import { PoolProvider } from './contexts/PoolContext';
import { ToastProvider } from './components/common/Toast';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';
import { PoolsPage } from './pages/PoolsPage';
import { PositionsPage } from './pages/PositionsPage';
import { AddLiquidityPage } from './pages/AddLiquidityPage';
import { PoolDetailPage } from './pages/PoolDetailPage';
import { RemoveLiquidityPage } from './pages/RemoveLiquidityPage';

function App() {
  return (
    <Router>
      <Web3Provider>
        <PoolProvider>
          <ToastProvider>
            <Layout>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/pools" element={<PoolsPage />} />
                <Route path="/positions" element={<PositionsPage />} />
                <Route path="/add-liquidity" element={<AddLiquidityPage />} />
                <Route path="/pool/:address" element={<PoolDetailPage />} />
                <Route path="/remove-liquidity/:address" element={<RemoveLiquidityPage />} />
              </Routes>
            </Layout>
          </ToastProvider>
        </PoolProvider>
      </Web3Provider>
    </Router>
  );
}

export default App;
