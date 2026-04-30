package main

import (
	"context"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App struct
type App struct {
	ctx context.Context
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// PickRepository 打开系统目录选择对话框，返回所选路径；取消则返回空字符串。
func (a *App) PickRepository() (string, error) {
	dir, err := runtime.OpenDirectoryDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "选择 Git 仓库根目录",
	})
	if err != nil {
		return "", err
	}
	if dir == "" {
		return "", nil
	}
	if err := validateGitRepo(dir); err != nil {
		return "", err
	}
	return dir, nil
}

// LoadGraph 读取指定路径仓库的提交列表（用于图形展示）。
func (a *App) LoadGraph(repoPath string) ([]Commit, error) {
	if err := validateGitRepo(repoPath); err != nil {
		return nil, err
	}
	return loadCommits(repoPath, 600)
}

// OpenRepository 校验路径是否为 Git 仓库（用于手动输入路径）。
func (a *App) OpenRepository(repoPath string) error {
	return validateGitRepo(repoPath)
}
