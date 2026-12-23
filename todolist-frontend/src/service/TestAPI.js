import React, { useEffect, useState } from "react";
import { BASE_URL } from "./api";

function TestAPI() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Lấy JWT token từ localStorage sau khi login (hoặc thay bằng placeholder khi test)
  const token =
    JSON.parse(localStorage.getItem("USER_INFO"))?.token || "<YOUR_JWT_TOKEN>";

  const domain =
    process.env.REACT_APP_TASKFLOW_SERVICE_DOMAIN ||
    BASE_URL + "/taskflow";

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch(`${domain}/v1/projects`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Lỗi: ${response.status}`);
        }

        const data = await response.json();
        setProjects(data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [domain, token]);

  if (loading) return <p>Đang tải danh sách project...</p>;
  if (error) return <p style={{ color: "red" }}>Lỗi: {error}</p>;

  return (
    <div>
      <h2>Danh sách project</h2>
      <ul>
        {projects.map((p) => (
          <li key={p.id}>{p.name}</li>
        ))}
      </ul>
    </div>
  );
}

export default TestAPI;
