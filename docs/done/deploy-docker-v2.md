# Hướng dẫn deploy MA6_Debt lên Raspberry Pi (v2)

Cập nhật: 16/12/2026. Bản cũ: [deploy-docker.md](deploy-docker.md).

Cách đọc:

- **[Đã chạy]**: đã làm thật trên Pi hoặc trên PC.
- **[Chưa thử]**: viết theo tài liệu chính thức hoặc suy từ cấu hình đang chạy, chưa làm thật lần nào.
- Chữ trong `<...>` là chỗ bạn tự điền. Repo này công khai, nên file này không ghi mật khẩu, khóa, email hay tên miền thật.

| Bạn muốn | Đọc mục |
|---|---|
| Cập nhật bản mới (hay dùng nhất) | [7](#7-cập-nhật-bản-mới) |
| Backup, khôi phục dữ liệu | [8](#8-backup-và-khôi-phục) |
| Cài lại từ đầu trên Pi mới | 1 đến 6, theo thứ tự |
| Gặp lỗi | [10](#10-lỗi-đã-gặp) |

## 0. Bức tranh chung

```text
PC: code -> build image arm64 -> push lên Docker Hub
                                      |
Pi: pull image -> chạy frontend + backend + PostgreSQL
                                      |
Tailscale Funnel -> link https công khai -> điện thoại, máy tính
Databasus -> backup DB mỗi ngày
```

| Món | Để làm gì | Bắt buộc? |
|---|---|---|
| Docker | Chạy app và DB | Có |
| Tailscale | Tạo link `https` công khai, khỏi mua tên miền | Có |
| Databasus | Backup DB tự động | Nên có |
| Coolify | Trang web để quản lý các app Docker | Không. App chạy được mà không cần nó |

Pi không chứa source code và không build. Data nằm trong Docker volume, nên thay image không làm mất data.

### Cần chuẩn bị

- Raspberry Pi dùng hệ điều hành **64-bit**, còn trống trên 10 GB.
- PC có Docker Desktop và Git.
- Tài khoản Docker Hub, Tailscale.
- Gmail đã bật xác minh 2 bước và có **App Password**, để gửi mail quên mật khẩu.
- Cloudflare R2, nếu muốn giữ backup bên ngoài Pi.
- Trình quản lý mật khẩu. Những thứ **phải cất bên ngoài Pi**:

| Cất cái gì | Mất thì sao |
|---|---|
| File `.env` của app | Phải tạo lại mọi khóa và mật khẩu |
| `Vapid__PublicKey`, `Vapid__PrivateKey` | Mọi điện thoại phải bật lại thông báo |
| `secret.key` của Databasus | **Không mở được backup đã mã hóa** |
| `APP_KEY` của Coolify | Không khôi phục được cấu hình Coolify |
| Khóa R2, App Password Gmail | Tạo lại được |

### Hai giá trị dùng nhiều lần

| Ký hiệu | Là gì | Tra ở đâu |
|---|---|---|
| `<TEN_MIEN>` | Tên miền Tailscale của Pi, dạng `ten-may.ten-mang.ts.net` | Trên Pi: `tailscale funnel status` |
| `<ID_APP>` | Mã Coolify đặt cho app | Trên Pi: `sudo ls /data/coolify/services` |

## 1. Pi mới: Docker và Tailscale

Bỏ qua mục này nếu Pi đã có sẵn.

### 1.1 Docker [Chưa thử]

Pi hiện tại đã có Docker từ trước. Nếu định cài Coolify (mục 2) thì bỏ qua bước này, vì trình cài Coolify tự cài Docker.

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo docker version
```

### 1.2 Nơi tải image [Đã chạy]

Docker Hub phải đứng **đầu tiên**. Nếu kho trung gian đứng trước, Pi có thể tải nhầm bản `latest` cũ.

Xem `/etc/docker/daemon.json`. Nếu có `registry-mirrors` thì sửa dòng đó thành:

```json
"registry-mirrors": ["https://registry-1.docker.io", "https://mirror.gcr.io", "https://docker.m.daocloud.io"]
```

Giữ nguyên các dòng khác. Không có `registry-mirrors` thì không cần thêm. Sửa xong:

```bash
sudo systemctl restart docker
```

> **Dùng `restart`, đừng dùng `reload`.** Ngày 16/12/2026, sau khi `reload`, các container tạo mới không ra được internet. Xem mục 10. `restart` làm mọi app trên Pi ngưng khoảng 1 phút.

### 1.3 Tailscale [Đã chạy]

```bash
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up
sudo tailscale set --hostname=<ten-may>
```

Lệnh `tailscale up` in ra một link. Mở link đó và đăng nhập để thêm Pi vào mạng của bạn.

## 2. Coolify (không bắt buộc)

### 2.1 Tình trạng hiện tại

- App được Coolify tạo ra từ tháng 3/2026, nên file nằm ở `/data/coolify/services/<ID_APP>/`.
- Từ 16/12/2026, app được cập nhật **bằng lệnh `docker compose`**, không qua Coolify. Những thay đổi này chưa được ghi vào Coolify.
- Coolify báo đỏ vì máy chủ khai trong đó vẫn mang IP cũ của Pi. App vẫn chạy bình thường.

> **Đừng bấm Deploy, Restart, Stop hay Delete cho app này trong Coolify.** Coolify có thể ghi đè file bằng cấu hình cũ của nó, làm mất link mới, khóa JWT, VAPID và SMTP.

### 2.2 Cài Coolify trên Pi mới [Chưa thử]

Yêu cầu theo tài liệu Coolify: hệ điều hành 64-bit, 2 CPU, 2 GB RAM, 10 GB đĩa.

```bash
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
```

Mở `http://<IP_CUA_PI>:8000` và **tạo tài khoản ngay**, vì người đầu tiên đăng ký sẽ thành admin có toàn quyền trên máy.

### 2.3 Đưa app vào Coolify [Chưa thử]

1. Backup DB trước (mục 8.1).
2. Tạo Project, thêm resource kiểu **Docker Compose**.
3. Dán file compose ở mục 3.1.
4. Nhập đủ các biến ở mục 3.2 vào phần Environment Variables.
5. Bấm Deploy.
6. Coolify tạo **volume mới nên DB sẽ trống**. Khôi phục dữ liệu theo mục 8.3.

Không chạy app mới song song với app cũ, vì cả hai cùng dùng cổng 3000 và 8080.

### 2.4 Backup cấu hình Coolify [Chưa thử]

Phần này chỉ giữ cấu hình của Coolify, **không có data của app**.

```bash
sudo grep '^APP_KEY=' /data/coolify/source/.env
sudo docker exec coolify-db pg_dump --format=custom --no-acl --no-owner --username=coolify coolify > ~/coolify-db.dmp
```

Cất `APP_KEY` và file `.dmp` bên ngoài Pi. Cách khôi phục: https://coolify.io/docs/core/backup-and-recovery/instance-restore

## 3. Cấu hình app

Với Pi hiện tại, hai file này đã có sẵn trong `/data/coolify/services/<ID_APP>/`. Phần dưới dành cho Pi mới không dùng Coolify.

### 3.1 File `~/ma6/docker-compose.yml` [Chưa thử]

Viết theo cấu hình đang chạy, bỏ `pgadmin` và `cloudflared` vì không còn dùng. File `docker-compose.yml` ở gốc repo là bản cũ, **thiếu JWT, VAPID và SMTP**, nên đừng dùng nó cho Pi.

```yaml
services:
  db:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5
    volumes:
      - ma6_pgdata:/var/lib/postgresql/data
    networks: [ma6_network]

  backend:
    image: shiroruct/ma6-backend:latest
    restart: always
    env_file: .env
    environment:
      ASPNETCORE_URLS: http://+:8080
      Cors__Origins: ${CORS_ORIGINS}
      ConnectionStrings__DefaultConnection: Host=db;Port=5432;Database=${POSTGRES_DB};Username=${POSTGRES_USER};Password=${POSTGRES_PASSWORD}
    ports:
      - "127.0.0.1:8080:8080"
    depends_on:
      db:
        condition: service_healthy
    networks: [ma6_network]

  frontend:
    image: shiroruct/ma6-frontend:latest
    restart: always
    ports:
      - "127.0.0.1:3000:3000"
    depends_on: [backend]
    networks: [ma6_network]

volumes:
  ma6_pgdata:
    name: ma6_pgdata

networks:
  ma6_network:
    name: ma6_network
```

### 3.2 File `.env`

Tên biến phải đúng từng chữ. `__` là **hai** dấu gạch dưới.

| Biến | Giá trị |
|---|---|
| `POSTGRES_USER` | Tên đăng nhập DB, tự đặt. Đây không phải tài khoản app |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` |
| `POSTGRES_DB` | `ma6_debt_db` |
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `CORS_ORIGINS` | `https://<TEN_MIEN>`, không có `/` ở cuối |
| `Jwt__Secret` | `openssl rand -hex 48`. Đổi khóa này thì mọi người phải đăng nhập lại |
| `Vapid__PublicKey`, `Vapid__PrivateKey` | Tạo một lần: `npx web-push generate-vapid-keys`. Dùng cho thông báo điện thoại |
| `Vapid__Subject` | `mailto:<email>`. Không bắt buộc |
| `Smtp__SenderEmail` | Gmail dùng để gửi |
| `Smtp__AppPassword` | App Password 16 ký tự, viết liền, không phải mật khẩu Gmail |

Không cần khai `Smtp__Host`, `Smtp__Port`, `Smtp__SenderName` vì đã có giá trị mặc định cho Gmail.

**Phải tự đặt `Jwt__Secret`.** Khóa mặc định nằm trong repo công khai, ai cũng đọc được và có thể giả đăng nhập.

`NEXT_PUBLIC_API_URL` **không** có tác dụng ở đây. Nó được gắn chết vào frontend lúc build (mục 4).

Khóa quyền đọc file:

```bash
chmod 600 ~/ma6/.env
```

### 3.3 Chạy lần đầu [Chưa thử]

Làm mục 4 trước để có image trên Docker Hub, rồi:

```bash
cd ~/ma6
sudo docker compose pull
sudo docker compose up -d
sudo docker compose ps
```

Backend tự tạo bảng khi khởi động. Có data cũ thì khôi phục theo mục 8.3.

## 4. Build và push trên PC [Đã chạy]

**Tự động [Chưa thử]:** merge vào nhánh `staging` là GitHub Actions (`.github/workflows/docker-staging.yml`) tự build 2 image arm64 và push lên `:latest` cùng tag mã commit. Quy trình nhánh: `dev` → `staging` → `main`. Cần cài một lần trong repo, mục Settings → Secrets and variables → Actions: secret `DOCKERHUB_USERNAME`, secret `DOCKERHUB_TOKEN` (token Docker Hub quyền Read & Write) và variable `NEXT_PUBLIC_API_URL` (`https://<TEN_MIEN>:8443`). Pi vẫn tự pull và chạy lại theo mục 7. Cách build tay bên dưới vẫn dùng được khi cần.

Mở Docker Desktop, commit xong code, rồi chạy trong PowerShell ở thư mục gốc repo. Build từ bản đã commit để file riêng như `.env` không lọt vào image.

```powershell
$domain = "<TEN_MIEN>"
$src = "$env:TEMP\ma6-build"

if (Test-Path $src) { Remove-Item -Recurse -Force $src }
New-Item -ItemType Directory $src | Out-Null
git archive --format=tar -o "$src\src.tar" HEAD
tar -xf "$src\src.tar" -C $src

docker build --platform linux/arm64 --provenance=false -t shiroruct/ma6-backend:latest "$src\backend"
docker build --platform linux/arm64 --provenance=false --build-arg "NEXT_PUBLIC_API_URL=https://${domain}:8443" -t shiroruct/ma6-frontend:latest "$src\frontend"

docker push shiroruct/ma6-backend:latest
docker push shiroruct/ma6-frontend:latest
```

- Build frontend lâu, riêng bước `pnpm build` mất gần 5 phút, vì PC phải giả lập chip arm64.
- Lệnh nào lỗi thì dừng ở đó, đừng push tiếp.
- **Đổi tên miền thì phải build lại frontend.** Sửa `.env` trên Pi không đủ.

## 5. Mở link công khai [Đã chạy]

```bash
sudo tailscale funnel --bg --https=443 http://127.0.0.1:3000
sudo tailscale funnel --bg --https=8443 http://127.0.0.1:8080
tailscale funnel status
```

Lần đầu, lệnh có thể in ra link để bạn bật quyền Funnel trên trang Tailscale. Bật xong thì chạy lại.

| Địa chỉ | Là gì | Ai vào được |
|---|---|---|
| `https://<TEN_MIEN>` | App | Mọi người |
| `https://<TEN_MIEN>:8443` | API | Mọi người |
| `https://<TEN_MIEN>:4005` | Databasus | Chỉ máy trong Tailscale của bạn |

Kiểm tra:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<TEN_MIEN>
curl -s -o /dev/null -w '%{http_code}\n' https://<TEN_MIEN>:8443/api/wallets
```

Kết quả đúng là `200` rồi `401`. Số `401` nghĩa là API đang chạy và đòi đăng nhập.

## 6. Databasus

### 6.1 Cài [Đã chạy]

Tạo `~/databasus/docker-compose.yml`:

```yaml
services:
  databasus:
    container_name: databasus
    image: databasus/databasus:v3.67.1
    ports:
      - "127.0.0.1:4005:4005"
    volumes:
      - ./databasus-data:/databasus-data
    networks: [ma6]
    restart: unless-stopped

networks:
  ma6:
    external: true
    name: <MANG_CUA_DB>
```

`<MANG_CUA_DB>`: Pi hiện tại là `<ID_APP>`. Pi mới theo mục 3.1 là `ma6_network`.

```bash
cd ~/databasus
sudo docker compose up -d
sudo tailscale serve --bg --https=4005 http://127.0.0.1:4005
```

> Dùng `serve`, **đừng dùng `funnel`** cho cổng 4005. `funnel` sẽ đưa trang quản lý backup ra internet.

> Ghi rõ `v3.67.1`, **đừng dùng `latest`**. Từ v3.67.2 Databasus bỏ `rclone`, tức là bỏ Google Drive, còn v3.81.0 không kết nối được R2. Đổi lại, bản cũ không có các bản vá bảo mật ra sau đó, nên càng phải giữ trang này riêng trong Tailscale.
>
> Đừng đổi phiên bản trên thư mục `databasus-data` đang dùng mà chưa sao lưu nó. Dữ liệu của bản mới có thể không mở được bằng bản cũ.

Mở `https://<TEN_MIEN>:4005` và tạo tài khoản ngay. Tài khoản đầu tiên là admin.

### 6.2 Thêm DB [Đã chạy]

| Ô | Điền |
|---|---|
| Host | Pi hiện tại: `db-<ID_APP>`. Pi mới: `db`. Không điền `localhost` |
| Port | `5432` |
| Username | `POSTGRES_USER` trong `.env`, **không phải email** |
| Password | `POSTGRES_PASSWORD` trong `.env` |
| DB name | `ma6_debt_db` |
| SSL mode | `disable` |

Lịch đề nghị: Daily, Encrypt backup files, giữ 3 tháng, tích **Backup failed**.

### 6.3 Nơi lưu

- **Local storage**: dễ nhất, nhưng backup nằm cùng thẻ nhớ với DB. Thẻ hỏng là mất cả hai.
- **Cloudflare R2 [Chưa thử]**: nằm ngoài Pi, nên có.
- **Google Drive [Chưa thử]**: chọn Type **Rclone**, cần tạo cấu hình `rclone` trên PC trước. Rắc rối hơn R2.

Cách thêm R2:

1. Cloudflare Dashboard, mục R2, tạo bucket `ma6-backup`, để riêng tư.
2. Tạo API token quyền **Object Read & Write**, chỉ cho bucket đó. Secret chỉ hiện một lần.
3. Databasus, Add storage, Type **S3**: region `auto`, endpoint `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, điền bucket và hai khóa.
4. Bấm Test connection.

> **Databasus v3.81.0 không kết nối được R2.** Lỗi hiện ra là `NotImplemented: versionId not implemented`. Đây là lỗi của Databasus, không phải do điền sai: bản này đọc lại file thử theo mã phiên bản, còn R2 không hỗ trợ. Giao diện bắt phải thử thành công mới cho lưu. Code của v3.67.1 không có bước đọc này.

### 6.4 Cất khóa giải mã

Khóa nằm ở `~/databasus/databasus-data/secret.key`. Thiếu nó thì **backup đã mã hóa không mở được**, kể cả khi file còn nguyên trên R2.

```bash
sudo cat ~/databasus/databasus-data/secret.key
sudo docker inspect databasus --format '{{.Image}}'
```

Lưu nội dung khóa vào trình quản lý mật khẩu. Ghi kèm phiên bản Databasus (đang dùng v3.67.1), vì cách khôi phục toàn bộ Databasus đòi đúng phiên bản.

### 6.5 Báo qua Discord

Discord: cài đặt kênh, Integrations, tạo Webhook, chép URL. Databasus: Add notifier, Type **Discord**, dán URL, bấm **Send test notification**. Coi URL webhook như mật khẩu.

Lỗi `lookup discord.com ... server misbehaving`: xem mục 10.

### 6.6 Quên mật khẩu Databasus [Chưa thử]

```bash
sudo docker exec -it databasus ./main --list-admins
sudo docker exec -it databasus ./main --new-password="<MAT_KHAU_MOI>" --email="<EMAIL>"
```

## 7. Cập nhật bản mới

### Bước 1: PC

Build và push theo mục 4.

### Bước 2: Pi, backup [Đã chạy]

Làm mục 8.1. **Bắt buộc nếu bản mới có migration**, vì backend tự sửa cấu trúc DB ngay khi khởi động.

### Bước 3: Pi, giữ bản cũ để quay lại [Đã chạy]

```bash
for a in backend frontend; do sudo docker tag shiroruct/ma6-$a:latest shiroruct/ma6-$a:before-$(date +%Y%m%d); done
```

### Bước 4: Pi, tải và thay [Đã chạy]

Pi hiện tại:

```bash
ID=<ID_APP>
D=/data/coolify/services/$ID

sudo docker pull shiroruct/ma6-backend:latest
sudo docker pull shiroruct/ma6-frontend:latest
sudo docker compose -p $ID --project-directory $D -f $D/docker-compose.yml up -d --no-deps --pull never backend frontend
```

`--no-deps` để không đụng tới container DB. Lần làm ngày 16/12/2026, app ngưng khoảng 30 giây.

Pi mới theo mục 3.1 thì đơn giản hơn:

```bash
cd ~/ma6 && sudo docker compose pull backend frontend && sudo docker compose up -d --no-deps backend frontend
```

### Bước 5: kiểm tra

1. Chạy hai lệnh `curl` ở mục 5.
2. Đăng nhập, xem số dư ví và sổ nợ.
3. Backend không lên thì xem log: `sudo docker logs --tail 50 backend-<ID_APP>`

### Quay lại bản cũ [Chưa thử]

```bash
for a in backend frontend; do sudo docker tag shiroruct/ma6-$a:before-<NGAY> shiroruct/ma6-$a:latest; done
```

Rồi chạy lại riêng lệnh `docker compose ... up -d` ở bước 4, **không chạy `docker pull`**. Nếu bản mới đã chạy migration, code cũ có thể không hợp với DB mới. Khi đó phải khôi phục thêm bản backup ở bước 2, và mất những gì đã nhập sau lúc backup.

## 8. Backup và khôi phục

Các lệnh dưới dùng biến `DB`. Đặt một lần ở đầu mỗi phiên terminal:

```bash
DB=db-<ID_APP>       # Pi hiện tại
# DB=ma6-db-1        # Pi mới theo mục 3.1
```

### 8.1 Backup tay [Đã chạy]

```bash
mkdir -p ~/ma6-backups && chmod 700 ~/ma6-backups
F=~/ma6-backups/ma6_debt_db-$(date +%Y%m%d-%H%M%S).dump
sudo docker exec $DB sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > $F
sudo docker exec -i $DB pg_restore -l < $F > /dev/null && echo "OK $F"
```

Phải thấy chữ `OK`. File này **không mã hóa** và chứa toàn bộ dữ liệu tài chính. Nhớ chép một bản ra ngoài Pi.

Gửi sang PC bằng Tailscale, PC phải đang bật (tên PC xem bằng `tailscale status`, giữ dấu `:` ở cuối):

```bash
sudo tailscale file cp $F <TEN_PC>:
```

File vào thư mục Downloads của Windows. Chuyển nó sang thư mục riêng **ngoài repo**.

Backup luôn cấu hình khi bạn sửa nó:

```bash
sudo cp /data/coolify/services/<ID_APP>/.env ~/ma6-backups/env-$(date +%Y%m%d).txt
sudo chmod 600 ~/ma6-backups/env-*.txt
```

### 8.2 Thử backup vào DB tạm [Đã chạy]

Không đụng DB thật. Nên làm định kỳ, vì backup chưa thử thì chưa chắc dùng được.

```bash
F=<DUONG_DAN_FILE_DUMP>
sudo docker exec $DB sh -c 'createdb -U "$POSTGRES_USER" ma6_restore_test'
sudo docker exec -i $DB sh -c 'pg_restore --no-owner -U "$POSTGRES_USER" -d ma6_restore_test' < $F
echo 'select count(*) from transactions;' | sudo docker exec -i $DB sh -c 'psql -U "$POSTGRES_USER" -d ma6_restore_test'
sudo docker exec $DB sh -c 'dropdb -U "$POSTGRES_USER" ma6_restore_test'
```

### 8.3 Khôi phục vào DB thật [Chưa thử]

> **Lệnh này thay toàn bộ dữ liệu hiện có bằng dữ liệu trong file.** Backup tay theo mục 8.1 trước, kể cả khi DB đang hỏng.

```bash
F=<DUONG_DAN_FILE_DUMP>
BE=backend-<ID_APP>    # Pi mới: ma6-backend-1
sudo docker stop $BE
sudo docker exec -i $DB sh -c 'pg_restore --clean --if-exists --no-owner --single-transaction -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < $F
sudo docker start $BE
```

Có lỗi thì `--single-transaction` hủy hết thay đổi, DB giữ như trước khi chạy.

### 8.4 Khôi phục từ Databasus [Chưa thử]

Khi Databasus còn chạy: mở DB trong giao diện, chọn bản backup, chọn Restore. **Nên khôi phục vào một DB tạm trước**, kiểm tra rồi mới đụng DB thật.

Khi Pi mất hẳn: cần file backup từ R2 và `secret.key`. Trang hướng dẫn giải mã tay của Databasus tự ghi là đã cũ: https://databasus.com/how-to-recover-without-databasus. Vì vậy thỉnh thoảng vẫn nên giữ thêm một bản dump tay theo mục 8.1 bên ngoài Pi.

## 9. Cài app trên iPhone [Chưa thử với bản deploy này]

1. Mở `https://<TEN_MIEN>` bằng **Safari**.
2. Bấm Chia sẻ, chọn **Thêm vào Màn hình chính**.
3. Mở app từ **icon vừa tạo**, không mở trong Safari. iPhone chỉ cho web gửi thông báo khi đã cài ra màn hình chính (iOS 16.4 trở lên).
4. Đăng nhập, vào trang Hồ sơ, bật thông báo, bấm gửi thử.

Muốn dùng được quên mật khẩu, tài khoản phải có email. Thêm ở trang Hồ sơ.

## 10. Lỗi đã gặp

| Dấu hiệu | Nguyên nhân | Cách sửa |
|---|---|---|
| Container không ra internet, báo `server misbehaving`. Mail và thông báo không gửi được | Đã `reload` Docker sau khi sửa `daemon.json` | Kiểm tra rồi `restart` Docker, xem dưới bảng |
| Pull `latest` nhưng vẫn ra bản cũ | Kho trung gian đứng trước Docker Hub | Mục 1.2 |
| Databasus: `password authentication failed for user "<email>"` | Điền email vào ô Username | Dùng `POSTGRES_USER` |
| Đăng nhập hoặc lưu bị `403` | `CORS_ORIGINS` không khớp link đang mở | Sửa `.env`, chạy lại lệnh `up -d` ở mục 7 |
| App mở được nhưng gọi sai API | Frontend build với địa chỉ cũ | Build lại theo mục 4 |
| Quên mật khẩu báo thành công nhưng không có mail | Tài khoản chưa có email, thiếu SMTP, hoặc container mất mạng. App cố ý luôn báo giống nhau | Xem thư mục Spam, rồi kiểm tra lần lượt từng nguyên nhân |
| Backend không khởi động sau khi cập nhật | Có thể migration bị lỗi | Đọc log, quay lại bản cũ theo mục 7 |
| Databasus: `versionId not implemented` khi thêm R2 | Lỗi của Databasus v3.81.0 | Dùng v3.67.1, xem mục 6.1 |
| Coolify báo đỏ | IP cũ của Pi | Không ảnh hưởng app, xem mục 2.1 |

Kiểm tra mạng của container:

```bash
for c in databasus backend-<ID_APP>; do sudo docker exec $c getent hosts smtp.gmail.com > /dev/null && echo "$c OK" || echo "$c MAT MANG"; done
```

Nếu mất mạng, backup theo mục 8.1 rồi:

```bash
sudo systemctl restart docker
```

## 11. Lệnh nguy hiểm

| Đừng chạy | Vì sao |
|---|---|
| `docker compose down -v` | Chữ `-v` **xóa luôn data** |
| `docker volume rm`, `docker volume prune`, `docker system prune --volumes` | Có thể xóa data |
| `tailscale funnel` cho cổng 4005 hoặc 5432 | Đưa Databasus hoặc DB ra internet |
| Gửi `.env`, `secret.key`, webhook vào chat hoặc commit lên Git | Lộ thì phải đổi hết khóa |

## 12. Việc còn lại

- [ ] Thử khôi phục một bản backup của Databasus.
- [ ] Thêm R2, để backup không chỉ nằm trên Pi.
- [ ] Cất `.env`, `secret.key`, `APP_KEY` bên ngoài Pi.
- [ ] Thử mail quên mật khẩu thật.
- [ ] Thử cài app và nhận thông báo trên iPhone.
- [ ] Thử khởi động lại cả máy Pi, xem mọi thứ có tự lên không.
- [ ] Link đặt lại mật khẩu còn bị ghi vào log backend khi gửi mail lỗi. Cần sửa code.
- [ ] Bỏ khóa JWT mặc định khỏi repo.
