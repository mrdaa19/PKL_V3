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
	stdhttp "net/http"
	"strings"
	"time"

	"github.com/goravel/framework/facades"
)

const (
	MaxSwafotoBytes = 2 << 20 // 2 MB
	MaxImageWidth   = 4096
	MaxImageHeight  = 4096
	SwafotoDisk     = "local"
	swafotoPrefix   = "private/swafoto/"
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

// StorageDriver memisahkan akses disk Goravel agar SwafotoService mudah diuji dengan unit test.
type StorageDriver interface {
	Put(file, content string) error
	Get(file string) (string, error)
	Delete(files ...string) error
}

type goravelStorageDriver struct {
	disk string
}

func (d *goravelStorageDriver) Put(file, content string) error {
	return facades.Storage().Disk(d.disk).Put(file, content)
}

func (d *goravelStorageDriver) Get(file string) (string, error) {
	return facades.Storage().Disk(d.disk).Get(file)
}

func (d *goravelStorageDriver) Delete(files ...string) error {
	return facades.Storage().Disk(d.disk).Delete(files...)
}

type SwafotoService struct {
	storage StorageDriver
	nowFunc func() time.Time
}

func NewSwafotoService() *SwafotoService {
	return &SwafotoService{
		storage: &goravelStorageDriver{disk: SwafotoDisk},
		nowFunc: time.Now,
	}
}

func NewSwafotoServiceWithDriver(driver StorageDriver) *SwafotoService {
	return &SwafotoService{
		storage: driver,
		nowFunc: time.Now,
	}
}

func (s *SwafotoService) Store(userID uint, fh *multipart.FileHeader) (string, error) {
	if fh == nil {
		return "", ErrInvalidMIME
	}
	if fh.Size > MaxSwafotoBytes {
		return "", ErrFileTooLarge
	}

	src, err := fh.Open()
	if err != nil {
		return "", errors.New("gagal membaca file upload")
	}
	defer src.Close()

	return s.StoreReader(userID, src)
}

func (s *SwafotoService) StoreReader(userID uint, r io.Reader) (string, error) {
	// Baca batas maksimal + 1 byte untuk mencegah payload dengan header size palsu.
	data, err := io.ReadAll(io.LimitReader(r, MaxSwafotoBytes+1))
	if err != nil {
		return "", errors.New("gagal memproses stream file")
	}
	if len(data) == 0 {
		return "", ErrInvalidMIME
	}
	if len(data) > MaxSwafotoBytes {
		return "", ErrFileTooLarge
	}

	// Validasi MIME asli berdasarkan magic bytes (512 byte pertama).
	detectedMIME := stdhttp.DetectContentType(data)
	ext, ok := allowedMIMEExtMap[detectedMIME]
	if !ok {
		return "", ErrInvalidMIME
	}

	// Validasi struktur dan dimensi gambar aktual untuk mencegah polyglot/image bomb.
	cfg, _, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width > MaxImageWidth || cfg.Height > MaxImageHeight {
		return "", ErrCorruptImage
	}

	randomName, err := generateRandomHex(16)
	if err != nil {
		return "", errors.New("gagal membuat nama file aman")
	}

	now := s.nowFunc()
	storagePath := fmt.Sprintf("%s%04d/%02d/%d_%s%s", swafotoPrefix, now.Year(), now.Month(), userID, randomName, ext)

	if err := s.storage.Put(storagePath, string(data)); err != nil {
		return "", errors.New("gagal menyimpan file ke storage")
	}

	return storagePath, nil
}

func (s *SwafotoService) Read(storagePath string) ([]byte, string, error) {
	if !strings.HasPrefix(storagePath, swafotoPrefix) || strings.Contains(storagePath, "..") {
		return nil, "", ErrInvalidPath
	}

	raw, err := s.storage.Get(storagePath)
	if err != nil {
		return nil, "", err
	}

	data := []byte(raw)
	mimeType := stdhttp.DetectContentType(data)
	if _, ok := allowedMIMEExtMap[mimeType]; !ok {
		return nil, "", ErrInvalidMIME
	}

	return data, mimeType, nil
}

func (s *SwafotoService) Delete(storagePath string) error {
	if !strings.HasPrefix(storagePath, swafotoPrefix) || strings.Contains(storagePath, "..") {
		return ErrInvalidPath
	}
	return s.storage.Delete(storagePath)
}

func generateRandomHex(numBytes int) (string, error) {
	b := make([]byte, numBytes)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}
