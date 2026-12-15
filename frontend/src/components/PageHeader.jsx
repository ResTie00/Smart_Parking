import { Link } from 'react-router-dom';
import { BackIcon } from './Icons';

function PageHeader({ backTo, backLabel, children }) {
    return (
        <header className="header">
            <Link to={backTo} className="back" aria-label={backLabel}>
                <BackIcon />
            </Link>
            <div className="header__text">{children}</div>
        </header>
    );
}

export default PageHeader;
