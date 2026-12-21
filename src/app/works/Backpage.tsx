
"use client"

import { useEffect, useState } from "react"
import Reaction from "@/components/Reaction"

interface Project {
  id: string
  title: string
}

export default function Works() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("https://cdn.rifaldo.my.id/gallery/data.json")
      .then((res) => {
        if (!res.ok) throw new Error("Gagal mengambil data project")
        return res.json()
      })
      .then((data) => {
        setProjects(data)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <main style={{
      maxWidth: "800px",
      margin: "0 auto",
      padding: "40px 20px",
      color: "#222"
    }}>
      <h1>Reaction & Share Testing</h1>
      <p>Testing sistem interaksi portfolio.</p>

      {loading && <p>Memuat project...</p>}

      {!loading && projects.length === 0 && (
        <p>Tidak ada project ditemukan.</p>
      )}

      {projects.map((project) => (
        <section
          key={project.id}
          style={{
            padding: "20px 0",
            borderBottom: "1px solid #ddd"
          }}
        >
          <h2>{project.title}</h2>

          <p style={{ fontSize: "12px", color: "#777" }}>
            ID: {project.id}
          </p>

          <Reaction
            projectId={project.id}
            title={project.title}
          />
        </section>
      ))}
    </main>
  )
}
