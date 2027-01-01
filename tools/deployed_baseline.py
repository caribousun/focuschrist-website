#!/usr/bin/env python3
"""Resolve last actual successful GitHub Pages deploy from trusted Actions jobs.
A successful workflow alone is insufficient; its deploy step must have succeeded.
Run only in the repository Actions context with actions:read. Fail closed.
"""
import json,os,urllib.parse,urllib.request,re
from datetime import datetime

def select_deploy(runs,jobs):
    successful=[]
    for run in runs:
        if run.get('head_branch')!='main' or run.get('status')!='completed':continue
        for job in jobs(run):
            for step in job.get('steps',[]):
                if step.get('name')=='Deploy to GitHub Pages' and step.get('conclusion')=='success' and step.get('completed_at'):
                    sha=run.get('head_sha','')
                    if not re.fullmatch(r'[0-9a-f]{40}',sha):raise ValueError('invalid workflow head SHA')
                    successful.append((datetime.fromisoformat(step['completed_at'].replace('Z','+00:00')),sha,run['id'],run.get('run_attempt',1)))
    if not successful:raise ValueError('no actual successful Pages deployment step found')
    t,sha,id_,attempt=max(successful)
    return {'deployed_sha':sha,'run_id':id_,'run_attempt':attempt,'completed_at':t.isoformat()}

def resolve():
    token=os.environ.get('GH_TOKEN');repo=os.environ.get('GITHUB_REPOSITORY');api=os.environ.get('GITHUB_API_URL','https://api.github.com')
    if not token or not repo or not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',repo):raise ValueError('trusted Actions context missing')
    def get(path):
        req=urllib.request.Request(api+'/repos/'+repo+path,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'})
        with urllib.request.urlopen(req,timeout=20) as r:return json.load(r)
    runs=[];page=1
    # Recent failed/canceled workflows can advance main without altering Pages.
    # Walk newest completed runs until a successful deploy is found; also inspect
    # all returned runs from the same page for rerun completion chronology.
    while page<=10:
        data=get('/actions/workflows/deploy-pages.yml/runs?branch=main&status=completed&per_page=30&page='+str(page));r=data['workflow_runs'];runs.extend(r)
        if len(r)<30 or any(x.get('conclusion')=='success' for x in r):break
        page+=1
    def jobs(run):
        if run.get('id')==int(os.environ.get('GITHUB_RUN_ID','0')):return []
        return get('/actions/runs/'+str(run['id'])+'/attempts/'+str(run.get('run_attempt',1))+'/jobs?per_page=100')['jobs']
    return select_deploy(runs,jobs)

if __name__=='__main__':print(json.dumps(resolve(),sort_keys=True))
