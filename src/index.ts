
import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as fs from 'fs';
import * as path from 'path';

const WORKSPACE = process.env.GITHUB_WORKSPACE;

async function globPaths(pattern: string): Promise<string[]> {
    const results: string[] = [];

    for await (const match of fs.promises.glob(pattern.split('\\').join('/'), { cwd: process.cwd() })) {
        results.push(path.resolve(process.cwd(), match));
    }

    return results;
}

const main = async () => {
    try {
        const packageRootInput = core.getInput(`package-root`) || `**/Packages/com.*`;
        let packagePath = undefined;
        const files = await globPaths(packageRootInput);
        if (files.length === 0) {
            throw Error('No package found.');
        }
        if (files.length > 1) {
            throw Error(`Multiple packages found!\n${files.join('\n')}`);
        }
        packagePath = path.relative(WORKSPACE || process.cwd(), files[0]).split(path.sep).join('/');
        await exec.exec('git', ['subtree', 'split', '--prefix', packagePath, '-b', 'upm']);
        await exec.exec('git', ['push', '-u', 'origin', 'upm', '--force']);
    } catch (error) {
        core.setFailed(error.message);
    }
}

main();
