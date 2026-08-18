import React from 'react';

const SkeletonLoader = ({ type = 'cards', count = 4 }) => {
  if (type === 'cards') {
    return (
      <div className="grid-cards-container">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="info-card skeleton-card">
            <div className="skeleton-line w-24 h-4 mb-2"></div>
            <div className="skeleton-line w-16 h-8 mb-2"></div>
            <div className="skeleton-line w-32 h-3"></div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="table-responsive-container p-4 space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-black/30 border border-gray-800/60 animate-pulse">
            <div className="skeleton-line w-20 h-4"></div>
            <div className="skeleton-line w-40 h-4"></div>
            <div className="skeleton-line w-28 h-4"></div>
            <div className="skeleton-line w-16 h-6 rounded-full"></div>
            <div className="skeleton-line w-12 h-6"></div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'details') {
    return (
      <div className="space-y-4 p-4">
        <div className="skeleton-line w-full h-24 rounded-xl"></div>
        <div className="skeleton-line w-full h-16 rounded-xl"></div>
        <div className="grid grid-cols-2 gap-4">
          <div className="skeleton-line w-full h-20 rounded-lg"></div>
          <div className="skeleton-line w-full h-20 rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 py-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-line w-full h-4"></div>
      ))}
    </div>
  );
};

export default SkeletonLoader;
