# Loads JAVA_HOME from backend/.env (if present) and starts Spring Boot in dev profile.
$envFile = Join-Path $PSScriptRoot '.env'
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
            $parts = $line.Split('=', 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            if ($key -eq 'JAVA_HOME' -and $val) {
                $env:JAVA_HOME = $val
                $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
            }
        }
    }
}

Push-Location $PSScriptRoot
try {
    .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
} finally {
    Pop-Location
}
