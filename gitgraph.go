package main

import (
	"fmt"
	"os/exec"
	"path/filepath"
	"strings"
)

// Commit 表示一条提交记录（供前端绘制 DAG）。
type Commit struct {
	Hash      string   `json:"hash"`
	ShortHash string   `json:"shortHash"`
	Parents   []string `json:"parents"`
	Subject   string   `json:"subject"`
	Author    string   `json:"author"`
	Date      string   `json:"date"`
	RefNames  []string `json:"refNames"`
}

const (
	fieldSep  = "\x1f"
	recordSep = "\x1e"
)

// loadCommits 使用本机 git 读取仓库提交（拓扑序，新在前）。
func loadCommits(repoPath string, limit int) ([]Commit, error) {
	if limit <= 0 || limit > 2000 {
		limit = 500
	}
	repoPath = filepath.Clean(repoPath)
	format := "%H" + fieldSep + "%P" + fieldSep + "%s" + fieldSep + "%an" + fieldSep + "%ci" + fieldSep + "%D" + recordSep
	cmd := exec.Command("git", "-C", repoPath, "log", "--all", "--topo-order", "-n", fmt.Sprintf("%d", limit), "--pretty=format:"+format)
	out, err := cmd.Output()
	if err != nil {
		if exit, ok := err.(*exec.ExitError); ok {
			return nil, fmt.Errorf("git 执行失败: %s", strings.TrimSpace(string(exit.Stderr)))
		}
		return nil, fmt.Errorf("无法执行 git，请确认已安装 Git 并在 PATH 中: %w", err)
	}
	raw := strings.TrimSuffix(string(out), recordSep)
	if strings.TrimSpace(raw) == "" {
		return nil, fmt.Errorf("仓库无提交或路径无效")
	}
	parts := strings.Split(raw, recordSep)
	commits := make([]Commit, 0, len(parts))
	for _, rec := range parts {
		rec = strings.TrimSpace(rec)
		if rec == "" {
			continue
		}
		f := strings.Split(rec, fieldSep)
		if len(f) < 6 {
			continue
		}
		hash := f[0]
		parents := strings.Fields(f[1])
		refs := parseRefDecorations(f[5])
		commits = append(commits, Commit{
			Hash:      hash,
			ShortHash: shortHash(hash),
			Parents:   parents,
			Subject:   f[2],
			Author:    f[3],
			Date:      f[4],
			RefNames:  refs,
		})
	}
	return commits, nil
}

func shortHash(h string) string {
	if len(h) <= 7 {
		return h
	}
	return h[:7]
}

func parseRefDecorations(d string) []string {
	d = strings.TrimSpace(d)
	if d == "" {
		return nil
	}
	chunks := strings.Split(d, ", ")
	out := make([]string, 0, len(chunks))
	for _, c := range chunks {
		c = strings.TrimSpace(c)
		if c == "" {
			continue
		}
		if strings.HasPrefix(c, "HEAD -> ") {
			out = append(out, strings.TrimPrefix(c, "HEAD -> "))
			continue
		}
		if strings.HasPrefix(c, "tag: ") {
			out = append(out, strings.TrimPrefix(c, "tag: "))
			continue
		}
		out = append(out, c)
	}
	return out
}

func validateGitRepo(repoPath string) error {
	repoPath = filepath.Clean(repoPath)
	cmd := exec.Command("git", "-C", repoPath, "rev-parse", "--git-dir")
	out, err := cmd.Output()
	if err != nil {
		return fmt.Errorf("不是有效的 Git 仓库: %s", repoPath)
	}
	if strings.TrimSpace(string(out)) == "" {
		return fmt.Errorf("不是有效的 Git 仓库: %s", repoPath)
	}
	return nil
}
