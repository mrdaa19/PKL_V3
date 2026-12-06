package services

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const (
	MaxSwafotoBytes = 2 << 20 // 2 MB
	MaxImageWidth   = 4096
	MaxImageHeight  = 4096
	DefaultBaseDir  = "storage/app/private/swafoto"
)

var (
	ErrFileTooLarge   = errors.New("ukuran file melebihi batas maksimal 2 MB")
	ErrInvalidMIME    = errors.New("format file tidak valid; hanya image/jpeg dan image/png yang diizinkan")
	ErrCorruptImage   = errors.New("file gambar rusak atau dimensi melebihi batas aman")
	ErrInvalidPath    = errors.New("path file swafoto tidak valid")
	allowedMIMEExtMap = map[string]string{
		"image/jpeg": ".jpg",
		"image/png":  ".png",
	}
)

type SwafotoService struct {
	baseDir string
	nowFunc func() time.Time
}

func NewSwafotoService(baseDir string) *SwafotoService {
	if strings.TrimSpace(baseDir) == "" {
		baseDir = DefaultBaseDir
	}
	return &SwafotoService{
		baseDir: filepath.Clean(baseDir),
		nowFunc: time.Now,
	}
}

func (s *SwafotoService) StoreMultipart(userID int64, fh *multipart.FileHeader) (string, error) {
	if fh == nil {
		return "", ErrInvalidMIME
	}
	if fh.Size > MaxSwafotoBytes {
		return "", ErrFileTooLarge
	}
	f, err := fh.Open()
	if err != nil {
		return "", errors.New("gagal membuka file upload")
	}
	defer f.Close()

	return s.StoreReader(userID, f)
}

func (s *SwafotoService) StoreReader(userID int64, r io.Reader) (string, error) {
	// Baca batas maksimal + 1 byte untuk mendeteksi payload yang memalsukan ukuran header.
	data, err := io.ReadAll(io.LimitReader(r, MaxSwafotoBytes+1))
	if err != nil {
		return "", errors.New("gagal membaca stream file")
	}
	if len(data) == 0 {
		return "", ErrInvalidMIME
	}
	if len(data) > MaxSwafotoBytes {
		return "", ErrFileTooLarge
	}

	// Validasi MIME asli berdasarkan magic bytes (abaikan Content-Type & ekstensi klien).
	detectedMIME := http.DetectContentType(data)
	ext, ok := allowedMIMEExtMap[detectedMIME]
	if !ok {
		return "", ErrInvalidMIME
	}

	// Validasi struktur & dimensi gambar (anti-polyglot / decompression bomb).
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width > MaxImageWidth || cfg.Height > MaxImageHeight {
		return "", ErrCorruptImage
	}

	randHex, err := randomHex(16)
	if err != nil {
		return "", errors.New("gagal membuat nama file acak")
	}

	now := s.nowFunc()
	relPath := filepath.ToSlash(filepath.Join(
		fmt.Sprintf("%04d", now.Year()),
		fmt.Sprintf("%02d", now.Month()),
		fmt.Sprintf("%d_%s%s", userID, randHex, ext),
	))

	fullPath, err := s.resolveSafePath(relPath)
	if err != nil {
		return "", err
	}

	if err := os.MkdirAll(filepath.Dir(fullPath), 0o750); err != nil {
		return "", errors.New("gagal menyiapkan direktori storage")
	}
	if err := os.WriteFile(fullPath, data, 0o640); err != nil {
		return "", errors.New("gagal menyimpan file swafoto")
	}

	return relPath, nil
}

func (s *SwafotoService) Read(relPath string) ([]byte, string, error) {
	fullPath, err := s.resolveSafePath(relPath)
	if err != nil {
		return nil, "", err
	}

	data, err := os.ReadFile(fullPath)
	if err != nil {
		return nil, "", err
	}

	mimeType := http.DetectContentType(data)
	if _, ok := allowedMIMEExtMap[mimeType]; !ok {
		return nil, "", ErrInvalidMIME
	}

	return data, mimeType, nil
}

func (s *SwafotoService) Delete(relPath string) error {
	fullPath, err := s.resolveSafePath(relPath)
	if err != nil {
		return err
	}
	return os.Remove(fullPath)
}

func (s *SwafotoService) resolveSafePath(relPath string) (string, error) {
	if relPath == "" || strings.Contains(relPath, "..") || filepath.IsAbs(relPath) {
		return "", ErrInvalidPath
	}
	baseAbs, err := filepath.Abs(s.baseDir)
	if err != nil {
		return "", ErrInvalidPath
	}
	targetAbs, err := filepath.Abs(filepath.Join(baseAbs, filepath.FromSlash(relPath)))
	if err != nil {
		return "", ErrInvalidPath
	}
	prefix := baseAbs + string(os.PathSeparator)
	if !strings.HasPrefix(targetAbs, prefix) {
		return "", ErrInvalidPath
	}
	return targetAbs, nil
}

func randomHex(n int) (string, error) {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}
