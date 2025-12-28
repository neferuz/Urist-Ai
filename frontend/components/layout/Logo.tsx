import React from 'react';

export const Logo: React.FC<{ size?: number }> = ({ size = 28 }) => {
  const lineLength = size * 1.2; // Линия выходит за пределы круга
  const lineWidth = 3; // Толщина линии
  
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      {/* Circle */}
      <div 
        className="absolute rounded-full bg-black"
        style={{ 
          width: size, 
          height: size,
        }}
      />
      {/* Diagonal line - проходит через центр и выходит за пределы */}
      <div
        className="absolute bg-black"
        style={{
          width: `${lineLength}px`,
          height: `${lineWidth}px`,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%) rotate(45deg)',
          transformOrigin: 'center',
        }}
      />
    </div>
  );
};

