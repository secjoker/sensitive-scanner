# 后端API接口测试脚本

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "后端API接口测试工具" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$backendPort = 8081
$apiBase = "http://localhost:$backendPort/api"

# 1. 检查端口监听
Write-Host "[1] 检查后端服务状态..." -ForegroundColor Yellow
$portListening = Get-NetTCPConnection -LocalPort $backendPort -ErrorAction SilentlyContinue
if ($portListening) {
    Write-Host "[✓] 端口 $backendPort 正在监听" -ForegroundColor Green
    $portListening | Format-Table LocalAddress, LocalPort, State, OwningProcess -AutoSize
} else {
    Write-Host "[✗] 端口 $backendPort 未监听" -ForegroundColor Red
    Write-Host "[提示] 后端服务可能未启动" -ForegroundColor Yellow
}
Write-Host ""

# 2. 测试健康检查接口
Write-Host "[2] 测试健康检查接口..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$apiBase/health" -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "[✓] 健康检查接口正常 (状态码: $($response.StatusCode))" -ForegroundColor Green
    Write-Host "响应内容:" -ForegroundColor Cyan
    $response.Content | ConvertFrom-Json | ConvertTo-Json -Depth 10
} catch {
    Write-Host "[✗] 健康检查接口失败" -ForegroundColor Red
    Write-Host "错误信息: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        Write-Host "HTTP状态码: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}
Write-Host ""

# 3. 测试配置接口
Write-Host "[3] 测试配置接口..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$apiBase/config" -Method GET -TimeoutSec 5 -ErrorAction Stop
    Write-Host "[✓] 配置接口正常 (状态码: $($response.StatusCode))" -ForegroundColor Green
} catch {
    Write-Host "[✗] 配置接口失败: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 4. 测试扫描接口（OPTIONS预检）
Write-Host "[4] 测试扫描接口（CORS预检）..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$apiBase/scan" -Method OPTIONS -TimeoutSec 5 -ErrorAction Stop
    Write-Host "[✓] CORS预检通过 (状态码: $($response.StatusCode))" -ForegroundColor Green
    Write-Host "CORS头信息:" -ForegroundColor Cyan
    $response.Headers | Format-Table
} catch {
    Write-Host "[✗] CORS预检失败: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 5. 检查前端配置
Write-Host "[5] 检查前端配置..." -ForegroundColor Yellow
$frontendDir = Join-Path $PSScriptRoot "..\frontend\sensitive-scanner-ui"
$apiConfigFile = Join-Path $frontendDir "src\services\api.ts"

if (Test-Path $apiConfigFile) {
    Write-Host "[信息] 前端API配置文件: $apiConfigFile" -ForegroundColor Cyan
    $apiConfig = Get-Content $apiConfigFile -Raw
    if ($apiConfig -match "localhost:(\d+)") {
        $frontendPort = $matches[1]
        Write-Host "前端配置的端口: $frontendPort" -ForegroundColor Cyan
        if ($frontendPort -ne $backendPort) {
            Write-Host "[✗] 端口不匹配！" -ForegroundColor Red
            Write-Host "   后端端口: $backendPort" -ForegroundColor Red
            Write-Host "   前端端口: $frontendPort" -ForegroundColor Red
        } else {
            Write-Host "[✓] 端口匹配" -ForegroundColor Green
        }
    }
} else {
    Write-Host "[✗] 找不到前端API配置文件" -ForegroundColor Red
}
Write-Host ""

# 6. 检查环境变量文件
Write-Host "[6] 检查环境变量配置..." -ForegroundColor Yellow
$envFiles = @(
    ".env",
    ".env.local",
    ".env.development"
)

foreach ($envFile in $envFiles) {
    $envPath = Join-Path $frontendDir $envFile
    if (Test-Path $envPath) {
        Write-Host "[信息] 找到环境变量文件: $envFile" -ForegroundColor Cyan
        Get-Content $envPath | Where-Object { $_ -match "API|VITE" } | ForEach-Object {
            Write-Host "   $_" -ForegroundColor Gray
        }
    }
}
Write-Host ""

# 7. 网络连接测试
Write-Host "[7] 网络连接测试..." -ForegroundColor Yellow
try {
    $tcpClient = New-Object System.Net.Sockets.TcpClient
    $tcpClient.Connect("localhost", $backendPort)
    if ($tcpClient.Connected) {
        Write-Host "[✓] TCP连接成功" -ForegroundColor Green
        $tcpClient.Close()
    }
} catch {
    Write-Host "[✗] TCP连接失败: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "测试完成" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "建议操作:" -ForegroundColor Yellow
Write-Host "1. 如果后端未启动: cd backend; go run main.go" -ForegroundColor White
Write-Host "2. 如果端口不匹配: 修改前端 .env 文件或 api.ts" -ForegroundColor White
Write-Host "3. 检查防火墙设置" -ForegroundColor White
Write-Host ""

