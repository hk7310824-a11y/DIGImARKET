import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Product, Order } from '../types';
import { formatPrice, cn } from '../lib/utils';
import { FileText, Video, ShoppingCart, CheckCircle, Clock, Library, ExternalLink, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function CustomerDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'browse' | 'library'>('browse');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const pQuery = query(collection(db, 'products'), where('isApproved', '==', true));
    const unsubscribeProducts = onSnapshot(pQuery, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });

    if (auth.currentUser) {
      const oQuery = query(
        collection(db, 'orders'), 
        where('userId', '==', auth.currentUser.uid),
        orderBy('createdAt', 'desc')
      );
      const unsubscribeOrders = onSnapshot(oQuery, (snapshot) => {
        setMyOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      });
      return () => {
        unsubscribeProducts();
        unsubscribeOrders();
      };
    }

    return () => unsubscribeProducts();
  }, []);

  const handleRequestAccess = async (product: Product) => {
    if (!auth.currentUser) return;

    // Check if already requested
    if (myOrders.some(o => o.productId === product.id)) {
      alert('You have already requested access to this product.');
      return;
    }

    try {
      await addDoc(collection(db, 'orders'), {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        productId: product.id,
        productTitle: product.title,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      alert('Access request sent! Please wait for admin approval.');
    } catch (error) {
      console.error('Error requesting access:', error);
    }
  };

  const filteredProducts = products.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const libraryProducts = products.filter(p => 
    myOrders.some(o => o.productId === p.id && o.status === 'approved')
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Digital Marketplace</h1>
          <p className="text-slate-500">Premium PDFs and Video Content</p>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <button
            onClick={() => setActiveTab('browse')}
            className={cn(
              "flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all",
              activeTab === 'browse' ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            )}
          >
            <ShoppingCart size={18} />
            Browse
          </button>
          <button
            onClick={() => setActiveTab('library')}
            className={cn(
              "flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all",
              activeTab === 'library' ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            )}
          >
            <Library size={18} />
            My Library
          </button>
        </div>
      </div>

      {activeTab === 'browse' ? (
        <div className="space-y-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <AnimatePresence>
              {filteredProducts.map((product) => {
                const order = myOrders.find(o => o.productId === product.id);
                const isApproved = order?.status === 'approved';
                const isPending = order?.status === 'pending';

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-xl hover:shadow-slate-200 transition-all duration-300 flex flex-col"
                  >
                    <div className="aspect-video bg-slate-50 relative overflow-hidden">
                      {product.thumbnailUrl ? (
                        <img 
                          src={product.thumbnailUrl} 
                          alt={product.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-slate-300">
                          {product.type === 'pdf' ? <FileText size={64} /> : <Video size={64} />}
                        </div>
                      )}
                      <div className="absolute top-4 left-4">
                        <span className="bg-white/90 backdrop-blur px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest text-slate-900 shadow-sm">
                          {product.type}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="text-lg font-bold text-slate-900 line-clamp-1">{product.title}</h3>
                        <span className="text-lg font-black text-slate-900">{formatPrice(product.price)}</span>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-2 mb-6 flex-1">{product.description}</p>
                      
                      {isApproved ? (
                        <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 p-3 rounded-xl justify-center">
                          <CheckCircle size={18} />
                          Owned
                        </div>
                      ) : isPending ? (
                        <div className="flex items-center gap-2 text-amber-600 font-bold text-sm bg-amber-50 p-3 rounded-xl justify-center">
                          <Clock size={18} />
                          Pending Approval
                        </div>
                      ) : (
                        <button
                          onClick={() => handleRequestAccess(product)}
                          className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200"
                        >
                          Request Access
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          {filteredProducts.length === 0 && (
            <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
              <p className="text-slate-400 font-medium">No products found matching your search.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <h2 className="text-xl font-bold text-slate-900">Your Purchased Content</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {libraryProducts.map((product) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                <div className="aspect-video bg-slate-50 relative">
                  {product.thumbnailUrl ? (
                    <img src={product.thumbnailUrl} alt={product.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-300">
                      {product.type === 'pdf' ? <FileText size={48} /> : <Video size={48} />}
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="font-bold text-slate-900 mb-4">{product.title}</h3>
                  {product.type === 'pdf' ? (
                    <a
                      href={product.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-emerald-600 text-white py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition-colors"
                    >
                      <FileText size={18} />
                      Download PDF
                    </a>
                  ) : (
                    <a
                      href={product.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-indigo-600 text-white py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
                    >
                      <Video size={18} />
                      Watch Video
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
            {libraryProducts.length === 0 && (
              <div className="col-span-full text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                <p className="text-slate-400 font-medium">You haven't purchased any products yet.</p>
                <button 
                  onClick={() => setActiveTab('browse')}
                  className="mt-4 text-slate-900 font-bold hover:underline"
                >
                  Start Browsing
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
