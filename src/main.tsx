import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import { NotificationProvider } from "./components/NotificationProvider"
import './index.css'

const rootElement = document.getElementById("root")!

ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
        <NotificationProvider>
            <App />
        </NotificationProvider>
    </React.StrictMode>
)
