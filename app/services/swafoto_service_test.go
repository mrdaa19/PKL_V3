package services

import (
	"bytes"
	"errors"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"strings"
	"testing"
)

type memoryStorageDriver struct {
	files map[string]string
}

func newMemoryStorageDriver() *memoryStorageDriver {
	return &memoryStorageDriver{files: make(map[string]string)}
}

func (m *memoryStorageDriver) Put(file, content string) error {
	m.files[file] = content
	return nil
}

func (m *memoryStorageDriver) Get(file string) (string, error) {
	v, ok := m.files[file]
	if !ok {
		return "", errors.New("not found")
	}
	return v, nil
}

func (m *memoryStorageDriver) Delete(files ...string) error {
	for _, f := range files {
		delete(m.files, f)
	}
	return nil
}

func generateValidPNG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	img.Set(0, 0, color.RGBA{R: 255, G: 0, B: 0, A: 255})
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatalf("failed encoding png: %v", err)
	}
	return buf.Bytes()
}

func generateValidJPEG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 80}); err != nil {
		t.Fatalf("failed encoding jpeg: %v", err)
	}
	return buf.Bytes()
}

func TestSwafotoService_ValidPNGAndJPEG(t *testing.T) {
	mem := newMemoryStorageDriver()
	svc := NewSwafotoServiceWithDriver(mem)

	pngPath, err := svc.StoreReader(42, bytes.NewReader(generateValidPNG(t, 64, 64)))
	if err != nil {
		t.Fatalf("expected valid PNG to succeed, got %v", err)
	}
	if !strings.HasPrefix(pngPath, "private/swafoto/") || !strings.HasSuffix(pngPath, ".png") {
		t.Fatalf("unexpected PNG path: %s", pngPath)
	}

	jpgPath, err := svc.StoreReader(42, bytes.NewReader(generateValidJPEG(t, 64, 64)))
	if err != nil {
		t.Fatalf("expected valid JPEG to succeed, got %v", err)
	}
	if !strings.HasPrefix(jpgPath, "private/swafoto/") || !strings.HasSuffix(jpgPath, ".jpg") {
		t.Fatalf("unexpected JPEG path: %s", jpgPath)
	}
}

func TestSwafotoService_RejectSpoofedMIME(t *testing.T) {
	svc := NewSwafotoServiceWithDriver(newMemoryStorageDriver())
	payload := []byte("<?php system($_GET['cmd']); ?>")

	_, err := svc.StoreReader(1, bytes.NewReader(payload))
	if !errors.Is(err, ErrInvalidMIME) {
		t.Fatalf("expected ErrInvalidMIME, got %v", err)
	}
}

func TestSwafotoService_RejectOversizedFile(t *testing.T) {
	svc := NewSwafotoServiceWithDriver(newMemoryStorageDriver())
	oversized := bytes.Repeat([]byte("A"), MaxSwafotoBytes+10)

	_, err := svc.StoreReader(1, bytes.NewReader(oversized))
	if !errors.Is(err, ErrFileTooLarge) {
		t.Fatalf("expected ErrFileTooLarge, got %v", err)
	}
}

func TestSwafotoService_RejectCorruptPNGHeader(t *testing.T) {
	svc := NewSwafotoServiceWithDriver(newMemoryStorageDriver())
	// PNG magic bytes valid tapi isi korup.
	corruptPNG := append([]byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}, []byte("corrupt-data")...)

	_, err := svc.StoreReader(1, bytes.NewReader(corruptPNG))
	if !errors.Is(err, ErrCorruptImage) {
		t.Fatalf("expected ErrCorruptImage, got %v", err)
	}
}

func TestSwafotoService_PreventPathTraversalOnRead(t *testing.T) {
	svc := NewSwafotoServiceWithDriver(newMemoryStorageDriver())

	_, _, err := svc.Read("private/swafoto/../../.env")
	if !errors.Is(err, ErrInvalidPath) {
		t.Fatalf("expected ErrInvalidPath, got %v", err)
	}
}
