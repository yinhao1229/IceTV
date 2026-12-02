# IceTV 项目长期记忆

## 生产服务器

| 项       | 值                                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------------------- |
| 主机     | `39.108.140.209`（阿里云深圳）                                                                              |
| 登录     | `root@39.108.140.209`，SSH 公钥 `C:\Users\Administrator\.workbuddy\icetv_key`                               |
| 站点     | `https://yh1229.website`（Let's Encrypt 正式证书），容器 `icetv` 只监听 `127.0.0.1:3000`，nginx 反代 80/443 |
| 部署目录 | `/opt/icetv`（只有 `compose.yml`、`.env`、`feeds`、`backups`、`access.txt`，**无源码**）                    |
| 镜像     | `ghcr.io/yinhao1229/icetv:<tag>`，GHCR 包公开，服务器匿名拉取，无需 token                                   |

- 升级流程：改 `compose.yml` 的 `image:` → `cd /opt/icetv && docker compose pull && docker compose up -d` → 验证容器 healthy 与页面版本号。
- 升级前备份到 `/opt/icetv-backups/pre-<commit>-*/`：sqlite 用 better-sqlite3 `.backup()` + WAL checkpoint，另存 `compose.yml`；数据库卷 `icetv_icetv-data`。
- **不要在服务器上构建**：1.8G 内存，`next build` 必被 OOM 杀（`cgroup.memory=nokmem` 致 swap 无效）。只用 CI 出的镜像。
- 站内升级面板不可用：未配 `UPDATER_URL` / `UPDATER_TOKEN`，`/api/admin/upgrade` 返回「当前部署未配置网页升级服务」。
- 后台配置存 sqlite `admin_config` 表 `id=1` 的 `config_json`（整份 AdminConfig），不是 JSON 文件；改库后重启容器，避免缓存覆盖。
- 本机出口与服务器出口差异大，批量探测源站不要用短超时下结论；服务器侧用站点搜索或后台「检测」验证。
