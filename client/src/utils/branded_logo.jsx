import lightLogo from '../images/logo.png';
import darkLogo from '../images/dark_logo.png';

export const BrandLogo = ({ className = '' }) => {
  return (
    <div className={`brand-logo ${className}`}>
      <img
        src={lightLogo}
        alt="Saandrone"
        className="logo-light"
      />

      <img
        src={darkLogo}
        alt=""
        aria-hidden="true"
        className="logo-dark"
      />
    </div>
  );
}