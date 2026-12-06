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

func makePNG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	img.Set(0, 0, color.RGBA{R: 15, G: 118, B: 110, A: 255})
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatalf("encode png: %v", err)
	}
	return buf.Bytes()
}

func makeJPEG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: 85}); err != nil {
		t.Fatalf("encode jpeg: %v", err)
	}
	return buf.Bytes()
}

func TestSwafotoService_StoreAndReadValidImages(t *testing.T) {
	svc := NewSwafotoService(t.TempDir())

	pngPath, err := svc.StoreReader(10, bytes.NewReader(makePNG(t, 64, 64)))
	if err != nil {
		t.Fatalf("expected valid PNG, got error: %v", err)
	}
	if !strings.HasSuffix(pngPath, ".png") {
		t.Fatalf("expected .png suffix, got %s", pngPath)
	}
	_, mime, err := svc.Read(pngPath)
	if err != nil || mime != "image/png" {
		t.Fatalf("expected image/png on Read, got mime=%s err=%v", mime, err)
	}

	jpgPath, err := svc.StoreReader(10, bytes.NewReader(makeJPEG(t, 64, 64)))
	if err != nil {
		t.Fatalf("expected valid JPEG, got error: %v", err)
	}
	if !strings.HasSuffix(jpgPath, ".jpg") {
		t.Fatalf("expected .jpg suffix, got %s", jpgPath)
	}
}

func TestSwafotoService_RejectSpoofedMIME(t *testing.T) {
	svc := NewSwafotoService(t.TempDir())
	_, err := svc.StoreReader(1, bytes.NewReader([]byte("<html><script>alert(1)</script></html>")))
	if !errors.Is(err, ErrInvalidMIME) {
		t.Fatalf("expected ErrInvalidMIME, got %v", err)
	}
}

func TestSwafotoService_RejectOversized(t *testing.T) {
	svc := NewSwafotoService(t.TempDir())
	oversized := bytes.Repeat([]byte("A"), MaxSwafotoBytes+32)
	_, err := svc.StoreReader(1, bytes.NewReader(oversized))
	if !errors.Is(err, ErrFileTooLarge) {
		t.Fatalf("expected ErrFileTooLarge, got %v", err)
	}
}

func TestSwafotoService_RejectCorruptPNG(t *testing.T) {
	svc := NewSwafotoService(t.TempDir())
	corrupt := append([]byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}, []byte("broken")...)
	_, err := svc.StoreReader(1, bytes.NewReader(corrupt))
	if !errors.Is(err, ErrCorruptImage) {
		t.Fatalf("expected ErrCorruptImage, got %v", err)
	}
}

func TestSwafotoService_BlockPathTraversal(t *testing.T) {
	svc := NewSwafotoService(t.TempDir())
	_, _, err := svc.Read("../../.env")
	if !errors.Is(err, ErrInvalidPath) {
		t.Fatalf("expected ErrInvalidPath, got %v", err)
	}
}
