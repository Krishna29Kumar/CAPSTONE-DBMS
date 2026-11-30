import {Navigate,Outlet} from 'react-router-dom';import {useAuth} from '../context/AuthContext';
export default function ProtectedRoute({roles}){const {user}=useAuth();if(!user)return <Navigate to="/" replace/>;if(roles&&!roles.includes(user.role))return <Navigate to={`/${user.role}`} replace/>;return <Outlet/>}
