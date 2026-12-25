// The workspace itself is served by VOS. The drawer serves only its local guide.
package main

import (
	_ "embed"
	"net/http"
	"os"
	"time"
)

//go:embed index.html
var page []byte

func main() {
	const path = "/app/com.ictrek.vai-space/"
	if len(os.Args) > 1 && os.Args[1] == "check" {
		c := http.Client{Timeout: 2 * time.Second}
		r, err := c.Get("http://127.0.0.1:8080" + path)
		if err != nil || r.StatusCode != 200 {
			os.Exit(1)
		}
		r.Body.Close()
		return
	}
	s := http.Server{Addr: ":8080", ReadHeaderTimeout: 5 * time.Second, WriteTimeout: 5 * time.Second, IdleTimeout: 15 * time.Second, MaxHeaderBytes: 32768}
	s.Handler = http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != path {
			http.NotFound(w, r)
			return
		}
		if r.Method != "GET" && r.Method != "HEAD" {
			w.WriteHeader(405)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'")
		w.Write(page)
	})
	if s.ListenAndServe() != nil {
		os.Exit(1)
	}
}
