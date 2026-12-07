# Đưa Đi Tu Online lên Google Play (AAB)

## 1. Tạo keystore upload (một lần)

Mở Terminal trên Mac:

```bash
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore ~/ditu-upload.jks \
  -alias ditu \
  -keyalg RSA -keysize 2048 -validity 10000
```

- Nhập **mật khẩu keystore** (ghi nhớ, không mất).
- Họ tên, tổ chức, thành phố, quốc gia (VN).
- Nếu `keytool: command not found`, dùng keytool của Android Studio:

```bash
/Applications/Android\ Studio.app/Contents/jbr/Contents/Home/bin/keytool -genkeypair -v \
  -storetype PKCS12 -keystore ~/ditu-upload.jks -alias ditu \
  -keyalg RSA -keysize 2048 -validity 10000
```

> Sao lưu `ditu-upload.jks` và mật khẩu ở 2 nơi an toàn. Mất keystore = không cập nhật được app (trừ khi dùng Play App Signing để reset upload key).

## 2. Cấu hình ký

```bash
cd ~/Desktop/Work/DiTuOnline/android
cp keystore.properties.example keystore.properties
nano keystore.properties
```

Điền:

```properties
storeFile=/Users/Amuro/ditu-upload.jks
storePassword=...mật khẩu keystore...
keyAlias=ditu
keyPassword=...mật khẩu key...
```

`keystore.properties` đã nằm trong `.gitignore` — không bị commit.

## 3. Build AAB bằng Android Studio

1. Mở Android Studio → **Open** → chọn thư mục `android/`.
2. **Build → Generate Signed Bundle / APK…**
3. Chọn **Android App Bundle** → **Next**.
4. **Choose existing** → chọn `~/ditu-upload.jks`, alias `ditu`, nhập mật khẩu.
5. Chọn **release** → **Finish**.
6. AAB nằm ở:

```
android/app/build/outputs/bundle/release/app-release.aab
```

## 4. Hoặc build bằng dòng lệnh

```bash
cd android
./gradlew bundleRelease
```

(Nếu chưa có `keystore.properties`, build sẽ ký bằng debug — chỉ để thử, **không upload**.)

## 5. Upload lên Play Console

1. Play Console → app → **Testing → Internal testing** → **Create new release**.
2. Upload `app-release.aab`.
3. Điền ghi chú phát hành → **Save → Review release → Start rollout**.
4. Bật **Play App Signing** (Google giữ khoá ký app; bạn giữ upload key).
5. Tăng `versionCode` trong `android/app/build.gradle` mỗi lần upload.

## Ghi chú kỹ thuật

- **minSdkVersion = 24** (Android 7.0+) — Play Automatic Protection yêu cầu tối thiểu 24.
- **versionCode** phải tăng mỗi lần upload; hiện `2`, versionName `1.0.1`.

## 6. Kiểm tra trước khi nộp

- [ ] Đã thay ID AdMob thật (không dùng ID test)
- [ ] `applicationId` = `com.ditu.online` (không đổi sau khi phát hành)
- [ ] Privacy policy + URL xoá tài khoản hoạt động
- [ ] Content rating, Data safety, Target audience 13+
- [ ] Ảnh/icon trong `store/`
- [ ] Chạy internal testing trên 1 máy thật
