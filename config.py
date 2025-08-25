# 文件清理配置
CLEANUP_CONFIG = {
    # 文件最大保留时间（小时）
    "max_file_age_hours": 24,
    
    # 定期清理间隔（秒）
    "cleanup_interval_seconds": 3600,  # 1小时
    
    # 是否在用户访问首页时清理上次会话
    "cleanup_on_home_visit": True,
    
    # 是否启用定期清理后台任务
    "enable_periodic_cleanup": True,
    
    # 最大磁盘使用量（MB），超过时强制清理
    "max_disk_usage_mb": 1000,
}

# 目录配置
DIRECTORIES = {
    "temp": "temp",
    "audios": "audios", 
    "exports": "exports",
    "logs": "logs"
}