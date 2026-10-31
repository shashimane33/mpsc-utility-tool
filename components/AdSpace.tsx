import { ReactNode } from 'react';

// 1. Explicitly define that AdSpace accepts a 'type' prop
interface AdSpaceProps {
  type: string; 
  children?: ReactNode; // Include this if AdSpace wraps other elements
}

// 2. Apply the interface to the component arguments
export const AdSpace = ({ type }: AdSpaceProps) => {
  return (
    <div className={`ad-container ad-${type}`}>
      {/* Your ad network or banner logic goes here */}
      <p>Advertisement Space ({type})</p>
    </div>
  );
};
