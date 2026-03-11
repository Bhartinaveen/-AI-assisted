import React, { useEffect, useState } from 'react';
import Papa from 'papaparse';
import { Star, Users, ExternalLink, Calendar, Building, Type, Hash, RefreshCcw, BookOpen, Heart, ShieldCheck } from 'lucide-react';

function App() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedDesc, setExpandedDesc] = useState({});

  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = () => {
    // Append a timestamp so that the browser doesn't cache an old version of the CSV
    const fetchUrl = `/dataset.csv?t=${new Date().getTime()}`;
    fetch(fetchUrl)
      .then(response => response.text())
      .then(csvText => {
        Papa.parse(csvText, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            setBooks(results.data);
            setLastUpdated(new Date());
            setLoading(false);
          }
        });
      });
  };

  useEffect(() => {
    fetchData();
    // Optional polling every 2 minutes
    const interval = setInterval(fetchData, 120000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-300">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 font-sans flex flex-col">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-xl border-b border-white/5">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Kindle<span className="text-indigo-400">Wise</span></span>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-0.5">Live Status</span>
              {lastUpdated && (
                <span className="text-xs text-emerald-400/80 font-medium">
                  Synced: {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </div>
            <button 
              onClick={fetchData}
              className="group flex items-center gap-2 px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-semibold transition-all hover:shadow-lg hover:shadow-indigo-500/25 active:scale-95"
            >
              <RefreshCcw size={16} className="group-active:rotate-180 transition-transform duration-500" />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-grow">
        <div className="container mx-auto px-4 py-20 max-w-7xl">
          <header className="mb-20 text-center relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-500/10 blur-[100px] rounded-full -z-10"></div>
            <div className="inline-flex items-center justify-center px-4 py-1.5 mb-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-widest leading-none">
              <Star className="w-3 h-3 mr-2 fill-current" />
              Now Updated
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight">
              Bestseller <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">Paranormal</span>
            </h1>
            <p className="text-slate-400 text-xl font-medium max-w-2xl mx-auto">
              Discover the top 15 most-read romance titles on Kindle, updated in real-time.
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
            {books.length > 0 ? (
              books.map((book, idx) => (
                <div 
                  key={idx} 
                  className="group bg-slate-800/40 backdrop-blur-xl border border-white/5 rounded-[2.5rem] p-8 hover:bg-slate-800/60 hover:border-indigo-500/30 hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-2 transition-all duration-500 relative overflow-hidden flex flex-col"
                >
                  {/* Giant Background Number */}
                  <div className="absolute -top-6 -right-4 text-[120px] font-black text-white/[0.03] group-hover:text-indigo-400/5 transition-colors select-none pointer-events-none z-0 tracking-tighter italic">
                    {book.Rank ? book.Rank.replace('#', '') : (idx + 1)}
                  </div>
                  
                  <div className="relative z-10 flex-grow">
                    {/* Title */}
                    <h2 className="text-2xl font-bold text-white mb-6 group-hover:text-indigo-300 transition-colors pr-10 leading-tight">
                      {book.Title}
                    </h2>
                    
                    {/* Meta details */}
                    <div className="space-y-4 mb-8">
                      <div className="flex items-center text-slate-300">
                        <div className="bg-slate-700/50 p-2.5 rounded-xl mr-4 group-hover:bg-indigo-500/20 transition-colors border border-white/5">
                          <Type size={18} className="text-indigo-400" />
                        </div>
                        <span className="text-base font-medium">{book.Author}</span>
                      </div>
                      
                      <div className="flex items-center text-emerald-400">
                        <div className="bg-slate-700/50 p-2.5 rounded-xl mr-4 group-hover:bg-emerald-500/20 transition-colors border border-white/5">
                          <Star size={18} className="fill-emerald-400 text-emerald-400" />
                        </div>
                        <span className="text-base font-semibold mr-3">{book.Rating || 'N/A'}</span>
                        <div className="h-4 w-px bg-slate-700 mr-3"></div>
                        <Users size={16} className="text-slate-400 mr-2" />
                        <span className="text-sm text-slate-400 font-medium mr-3">{book['Number of Reviews'] || '0'}</span>
                        {book.Price && (
                          <>
                            <div className="h-4 w-px bg-slate-700 mr-3"></div>
                            <span className="text-sm font-bold text-emerald-400 px-3 py-1 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                              {book.Price.replace('INR', '₹').replace('$', '₹')}
                            </span>
                          </>
                        )}
                      </div>
                      
                      {book.Publisher && (
                        <div className="flex items-center text-slate-400/80">
                          <Building size={16} className="mr-5 ml-2.5 text-slate-500" />
                          <span className="text-sm font-medium line-clamp-1">{book.Publisher}</span>
                        </div>
                      )}
                      
                      {book['Publication Date'] && !isNaN(new Date(book['Publication Date']).getTime()) && (
                        <div className="flex items-center text-slate-400/80">
                          <Calendar size={16} className="mr-5 ml-2.5 text-slate-500" />
                          <span className="text-sm font-medium">
                            {new Date(book['Publication Date']).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric'})}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {/* Description */}
                    <div className="relative">
                      <p className={`text-slate-400/80 text-sm leading-relaxed transition-all duration-500 ${expandedDesc[idx] ? '' : 'line-clamp-3'}`}>
                        {book.Description || "No description available for this title."}
                      </p>
                      {book.Description && book.Description.length > 120 && (
                        <button 
                          onClick={() => setExpandedDesc(prev => ({ ...prev, [idx]: !prev[idx] }))}
                          className="text-indigo-400 hover:text-indigo-300 text-xs font-bold uppercase tracking-widest mt-3 transition-colors focus:outline-none flex items-center gap-1"
                        >
                          {expandedDesc[idx] ? 'Close' : 'Show More'}
                          <div className={`w-1 h-1 rounded-full bg-indigo-400/50 ${expandedDesc[idx] ? 'hidden' : 'block'}`}></div>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="relative z-10 mt-10 pt-8 border-t border-white/5">
                    <a 
                      href={book.URL} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center w-full px-6 py-4 bg-white/5 hover:bg-white/10 text-white text-sm font-bold rounded-2xl border border-white/10 transition-all hover:scale-[1.02] active:scale-[0.98] group/btn"
                    >
                      Amazon Store
                      <ExternalLink size={18} className="ml-2 text-slate-500 group-hover/btn:text-white transition-colors" />
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-32 text-center">
                <div className="inline-flex items-center justify-center w-32 h-32 rounded-3xl bg-slate-800/50 border border-white/5 mb-8 animate-pulse shadow-inner">
                  <Hash className="w-12 h-12 text-slate-700" />
                </div>
                <h3 className="text-3xl font-black text-white mb-4">No Records Found</h3>
                <p className="text-slate-500 max-w-md mx-auto mb-10 text-lg leading-relaxed">
                  The local archive is currently offline. Please execute the scraper engine to synchronize the latest bestsellers.
                </p>
                <button 
                  onClick={fetchData}
                  className="px-8 py-3.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl font-bold transition-all shadow-xl shadow-indigo-500/20 active:scale-95"
                >
                  Listen for Data
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-white/5 bg-slate-900/50 backdrop-blur-md">
        <div className="container mx-auto px-6 py-12 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-indigo-500 p-1.5 rounded-lg">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white tracking-tight">Kindle<span className="text-indigo-400">Wise</span></span>
              </div>
              <p className="text-slate-500 text-sm max-w-xs leading-relaxed">
                Advanced scraping engine designed for real-time market insights into the Paranormal Romance genre.
              </p>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm uppercase tracking-widest mb-6">Security</h4>
              <div className="flex items-center gap-2 text-slate-500 text-sm">
                <ShieldCheck size={16} className="text-emerald-500" />
                Bot Protection Active
              </div>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm uppercase tracking-widest mb-6">Built with</h4>
              <div className="flex items-center gap-4 text-slate-600">
                <Heart size={18} className="text-pink-500 fill-pink-500/20" />
                <span>Modern React & Puppeteer</span>
              </div>
            </div>
          </div>
          <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
            <p className="text-slate-600 text-xs font-medium">
              © {new Date().getFullYear()} KindleWise Analytics. All rights reserved.
            </p>
            <div className="flex items-center gap-8">
              <a href="#" className="text-slate-600 hover:text-indigo-400 text-xs font-bold uppercase tracking-widest transition-colors">Privacy</a>
              <a href="#" className="text-slate-600 hover:text-indigo-400 text-xs font-bold uppercase tracking-widest transition-colors">Terms</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
