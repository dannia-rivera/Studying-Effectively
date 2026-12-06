$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path 'public/models' | Out-Null
Invoke-WebRequest -Uri 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task' -OutFile 'public/models/face_landmarker.task'
Write-Host 'Downloaded face model. Object detector model is optional: see README.'
