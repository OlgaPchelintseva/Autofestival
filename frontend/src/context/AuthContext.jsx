import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({children}){
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(()=>{
        const token = localStorage.getItem('access_token');
        if (token){
            api.get('/api/auth/my-profile/')
            .then((res) => setUser(res.data))
            .catch(() => {
                localStorage.removeItem('access_token');
                localStorage.removeItem('refresh_token');
            })
            .finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [])

    const login = async (username, password) => {
        const res = await api.post('/api/auth/login/', {username, password});
        localStorage.setItem('access_token', res.data.access);
        localStorage.setItem('refresh_token', res.data.refresh);
        const me = await api.get('/api/auth/my-profile/');
        setUser(me.data);
        return me.data;
    };

    const register = async (username, email, password, password2, first_name, last_name, profile) => {
        await api.post('/api/auth/register/', {username, email, password, password2, first_name, last_name, profile});
        return login(username, password);
    };

    const logout = async () => {
        const refresh = localStorage.getItem('refresh_token');
        await api.post('/api/auth/logout/', {refresh}).catch(() => {}).finally(() => {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            setUser(null);
        });
    };

    const updateUser = async (formData) => {
        const res = await api.patch('/api/auth/my-profile/', formData)
        setUser((prev) => ({
            ...prev,
            first_name: res.data.first_name,
            last_name: res.data.last_name,
            email: res.data.email,
            phone: res.data.phone,
            city: res.data.city
        }))
    }

    return (
        <AuthContext.Provider value={{user, loading, login, register, logout, updateUser}}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);